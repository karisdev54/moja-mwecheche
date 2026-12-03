// Everything is trimmed, because values pasted into Vercel often carry a hidden space or new line
const clean = (v: string | undefined) => (v ?? "").trim();

function need(name: string): string {
  const v = clean(process.env[name]);
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

// A typo must never quietly pick the wrong one
function base(): string {
  const env = clean(process.env.DARAJA_ENV);
  if (env === "production") return "https://api.safaricom.co.ke";
  if (env === "sandbox") return "https://sandbox.safaricom.co.ke";
  throw new Error('DARAJA_ENV must be exactly "sandbox" or "production"');
}

// The login token lasts about an hour, so reuse it
let cached: { token: string; until: number; base: string } | null = null;

async function getAccessToken(): Promise<string> {
  const b = base();
  if (cached && cached.base === b && Date.now() < cached.until) return cached.token;

  const auth = Buffer.from(`${need("DARAJA_CONSUMER_KEY")}:${need("DARAJA_CONSUMER_SECRET")}`).toString("base64");
  const res = await fetch(`${b}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(
      `Daraja login failed (${res.status}). Check the consumer key and secret for stray spaces, and that they belong to the ${clean(process.env.DARAJA_ENV)} app.`
    );
  }
  const json = (await res.json().catch(() => null)) as { access_token?: string; expires_in?: string | number } | null;
  if (!json?.access_token) throw new Error("Daraja login returned no token");

  const ttl = Math.max(60, Number(json.expires_in ?? 3599) - 120);
  cached = { token: json.access_token, until: Date.now() + ttl * 1000, base: b };
  return json.access_token;
}

async function post<T>(path: string, body: unknown, timeoutMs: number): Promise<{ ok: boolean; json: T | null }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getAccessToken();
    const res = await fetch(`${base()}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 401 && attempt === 0) {
      cached = null; // the token expired early: log in again once
      continue;
    }
    let json: T | null = null;
    try {
      json = (await res.json()) as T;
    } catch {
      // an empty or non-JSON reply
    }
    return { ok: res.ok, json };
  }
  throw new Error("Daraja rejected the access token");
}

const stamp = () => new Date().toISOString().replace(/\D/g, "").slice(0, 14);

type StkResult = {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage?: string;
  errorMessage?: string;
};

export async function stkPush(args: {
  phone: string; // 2547XXXXXXXX
  amount: number; // whole shillings
  reference: string; // max 12 chars
  description: string; // keep short
  callbackUrl: string;
}): Promise<StkResult> {
  if (!/^254[17]\d{8}$/.test(args.phone)) throw new Error("Invalid phone number format");
  if (!Number.isInteger(args.amount) || args.amount < 1) throw new Error("Invalid amount");

  const shortcode = need("DARAJA_SHORTCODE");
  const passkey = need("DARAJA_PASSKEY");
  const timestamp = stamp();
  const password = Buffer.from(shortcode + passkey + timestamp).toString("base64");

  const { ok, json } = await post<StkResult>(
    "/mpesa/stkpush/v1/processrequest",
    {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: clean(process.env.DARAJA_TRANSACTION_TYPE) || "CustomerPayBillOnline",
      Amount: args.amount,
      PartyA: args.phone,
      PartyB: clean(process.env.DARAJA_PARTY_B) || shortcode,
      PhoneNumber: args.phone,
      CallBackURL: args.callbackUrl,
      AccountReference: args.reference.slice(0, 12),
      TransactionDesc: args.description.slice(0, 13),
    },
    15000
  );

  if (!json || !ok || json.ResponseCode !== "0") {
    throw new Error(json?.errorMessage ?? json?.ResponseDescription ?? "STK push failed");
  }
  return json;
}

export type StkQueryResult = {
  state: "pending" | "success" | "failed";
  description: string;
};

export async function stkQuery(checkoutRequestId: string): Promise<StkQueryResult> {
  const shortcode = need("DARAJA_SHORTCODE");
  const passkey = need("DARAJA_PASSKEY");
  const timestamp = stamp();
  const password = Buffer.from(shortcode + passkey + timestamp).toString("base64");

  const { ok, json } = await post<{ ResultCode?: string | number; ResultDesc?: string }>(
    "/mpesa/stkpushquery/v1/query",
    { BusinessShortCode: shortcode, Password: password, Timestamp: timestamp, CheckoutRequestID: checkoutRequestId },
    8000
  );

  // While the customer is still entering the PIN, Safaricom answers with an error.
  // That means "not finished yet", not "failed".
  if (!ok || !json || json.ResultCode === undefined || json.ResultCode === "") {
    return { state: "pending", description: "Waiting for the customer to enter the PIN" };
  }

  const code = Number(json.ResultCode);
  if (code === 0) return { state: "success", description: json.ResultDesc ?? "Success" };
  if (code === 4999) return { state: "pending", description: "The transaction is still being processed" };
  return { state: "failed", description: json.ResultDesc ?? "Payment failed" };
}