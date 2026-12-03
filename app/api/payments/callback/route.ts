import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { stkQuery } from "@/lib/daraja";
import { markPaymentFailed, markPaymentSuccess } from "@/lib/payments";
import { allow } from "@/lib/ratelimit";
import { safeEqual } from "@/lib/safe";
import { readJson } from "@/lib/safe-input";
import { logServerError, recordError } from "@/lib/logError";

type CallbackBody = {
  Body?: {
    stkCallback?: {
      MerchantRequestID?: unknown;
      CheckoutRequestID?: unknown;
      ResultCode?: unknown;
      ResultDesc?: unknown;
      CallbackMetadata?: { Item?: unknown };
    };
  };
};

// Safaricom must always get a calm "accepted", whatever happens inside, or it gets confused
const accepted = () => NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
const forbidden = () => NextResponse.json({ error: "Forbidden" }, { status: 403 });

const callerIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();

// Optional: only accept calls from Safaricom's addresses. Set DARAJA_ALLOWED_IPS to a comma-separated list.
function ipAllowed(ip: string): boolean {
  const list = (process.env.DARAJA_ALLOWED_IPS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return list.length === 0 || list.includes(ip);
}

// In production a "paid" message is never taken on trust: ask Safaricom directly
async function safaricomSays(checkoutId: string): Promise<"success" | "failed" | "unknown"> {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await stkQuery(checkoutId);
      if (r.state === "success") return "success";
      if (r.state === "failed") return "failed";
    } catch {
      // try once more
    }
    await new Promise((res) => setTimeout(res, 1500));
  }
  return "unknown";
}

export async function POST(req: Request) {
  try {
    const ip = callerIp(req);

    // 1. Is this really our secret address, and (if you set it) really Safaricom?
    const expected = (process.env.DARAJA_CALLBACK_SECRET ?? "").trim();
    if (!expected) {
      await recordError({
        source: "server",
        message: "URGENT: DARAJA_CALLBACK_SECRET is not set, so M-Pesa confirmations are being refused",
        path: "payments/callback",
      });
      return forbidden();
    }
    const secret = (new URL(req.url).searchParams.get("secret") ?? "").trim();
    if (!safeEqual(secret, expected) || !ipAllowed(ip)) {
      if (!(await allow(`cb-bad:${ip || "unknown"}`, 10, 600))) {
        await recordError({
          source: "server",
          message: "Repeated calls to the M-Pesa callback address with a wrong secret or from an unknown address",
          path: "payments/callback",
        });
      }
      return forbidden();
    }
    if (!process.env.DARAJA_ALLOWED_IPS) console.log("payments/callback accepted from", ip); // lets you see Safaricom's real address

    // 2. What did they send?
    const payload = await readJson<CallbackBody>(req, 20_000);
    const cb = payload?.Body?.stkCallback;
    const checkoutId = typeof cb?.CheckoutRequestID === "string" ? cb.CheckoutRequestID : "";
    if (!cb || !/^[A-Za-z0-9_-]{5,100}$/.test(checkoutId)) return accepted();

    const resultCode = Number(cb.ResultCode);
    const desc = typeof cb.ResultDesc === "string" ? cb.ResultDesc.slice(0, 200) : "";
    const merchantId = typeof cb.MerchantRequestID === "string" ? cb.MerchantRequestID : null;

    const raw = cb.CallbackMetadata?.Item;
    const items = Array.isArray(raw) ? (raw as { Name?: unknown; Value?: unknown }[]) : [];
    const get = (name: string) => items.find((i) => i && i.Name === name)?.Value;
    const receipt = String(get("MpesaReceiptNumber") ?? "");
    const paidAmount = Number(get("Amount") ?? 0);

    // 3. Which payment is this?
    const { data: payment } = await supabaseAdmin
      .from("payments")
      .select("id,booking_id,amount,status,mpesa_receipt,merchant_request_id")
      .eq("checkout_request_id", checkoutId)
      .maybeSingle();

    if (!payment) {
      if (resultCode === 0) {
        await recordError({
          source: "server",
          message: `URGENT: M-Pesa says a payment succeeded (receipt ${receipt || "none"}, KES ${paidAmount}) but no payment matches checkout ${checkoutId}`,
          path: "payments/callback",
        });
      }
      return accepted();
    }

    if (payment.merchant_request_id && merchantId && payment.merchant_request_id !== merchantId) {
      await recordError({
        source: "server",
        message: `A callback for payment ${payment.id} carried a different merchant request ID. Ignored.`,
        path: "payments/callback",
      });
      return accepted();
    }

    // 4. Already done: only fill in a missing receipt
    if (payment.status === "success") {
      if (!payment.mpesa_receipt && receipt && resultCode === 0) {
        await supabaseAdmin.from("payments").update({ mpesa_receipt: receipt }).eq("id", payment.id);
      }
      return accepted();
    }

    // 5. The customer cancelled, or it failed
    if (resultCode !== 0) {
      if (payment.status === "pending") await markPaymentFailed(payment.id, desc || "Failed");
      return accepted();
    }

    // 6. Safaricom says the money arrived. Check everything before believing it.
    if (!/^[A-Za-z0-9]{8,20}$/.test(receipt) || paidAmount < Number(payment.amount)) {
      // The money may really have moved, so never mark this as failed. Leave it pending and tell the owner.
      await recordError({
        source: "server",
        message: `URGENT: payment ${payment.id} came back as paid with an odd receipt or amount (receipt ${receipt || "none"}, paid ${paidAmount}, expected ${payment.amount}). Left pending for review.`,
        path: "payments/callback",
      });
      return accepted();
    }

    if (process.env.DARAJA_ENV === "production") {
      const verdict = await safaricomSays(checkoutId);
      if (verdict !== "success") {
        await recordError({
          source: "server",
          message:
            verdict === "failed"
              ? `URGENT: a callback claimed payment ${payment.id} succeeded, but Safaricom says it failed. Possible fake callback. Left as it was.`
              : `Payment ${payment.id} is paid according to the callback, but Safaricom has not confirmed yet. It stays pending and the customer's app will settle it.`,
          path: "payments/callback",
        });
        return accepted();
      }
    }

    await markPaymentSuccess(payment, receipt, desc || "Success");
    return accepted();
  } catch (e) {
    await logServerError("payments/callback", e);
    return accepted();
  }
}