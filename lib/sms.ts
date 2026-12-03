import { toMsisdn } from "@/lib/phone";
import { allow } from "@/lib/ratelimit";

const clean = (v: string | undefined) => (v ?? "").trim();

// A missing AT_ENV means the sandbox, as before. Any other unknown value is refused, so a typo cannot silently send nothing.
function endpoint(): string | null {
  const env = clean(process.env.AT_ENV);
  if (env === "production") return "https://api.africastalking.com/version1/messaging";
  if (env === "" || env === "sandbox") return "https://api.sandbox.africastalking.com/version1/messaging";
  return null;
}

// Tells the owner. Loaded only when needed, so this file and logError never depend on each other at start-up.
async function alertOwner(message: string) {
  try {
    const { recordError } = await import("@/lib/logError");
    await recordError({ source: "server", message, path: "lib/sms" });
  } catch {
    // an alert problem must never break a text message
  }
}

export type SmsResult = "sent" | "skipped" | "limited" | "failed";

type RecipientReply = { SMSMessageData?: { Recipients?: { statusCode?: number | string; status?: string }[] } };

export async function sendSmsChecked(
  phone: string | null | undefined,
  message: string,
  opts: { alert?: boolean; keepNewlines?: boolean } = {}
): Promise<SmsResult> {
  const alert = opts.alert !== false; // the owner's own error texts pass alert:false, so a failure there can never loop

  const msisdn = toMsisdn(phone ?? "");
  if (!msisdn) return "skipped";

  const key = clean(process.env.AT_API_KEY);
  const url = endpoint();
  if (!key) return "skipped";
  if (!url) {
    console.error('sms: AT_ENV must be "sandbox" or "production"');
    if (alert && (await allow("sms-env-alert", 1, 86400, { failClosed: true }))) {
      await alertOwner('Text messages are switched off: AT_ENV must be exactly "sandbox" or "production"');
    }
    return "skipped";
  }

  const username = clean(process.env.AT_USERNAME) || (clean(process.env.AT_ENV) === "production" ? "" : "sandbox");
  if (!username) {
    console.error("sms: AT_USERNAME is not set");
    return "skipped";
  }

  // No control characters, no odd spacing, and never more than two message parts
    const flat = message.replace(/[\u0000-\u0008\u000b-\u001f\u007f]+/g, " ");
  const text = (
    opts.keepNewlines ? flat.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n") : flat.replace(/\s+/g, " ")
  )
    .trim()
    .slice(0, 300);
  if (!text) return "skipped";

  // Spending limits. If the limiter cannot run, nothing is sent rather than sending without a limit.
  const cap = Math.max(1, Number(process.env.SMS_DAILY_CAP) || 1000);
  if (!(await allow("sms-day", cap, 86400, { failClosed: true }))) {
    console.error(`sms: daily cap of ${cap} reached`);
    if (alert && (await allow("sms-cap-alert", 1, 86400, { failClosed: true }))) {
      await alertOwner(`The daily limit of ${cap} text messages was reached. No more will be sent today. Check for abuse.`);
    }
    return "limited";
  }
  if (!(await allow(`sms-to:${msisdn}`, 12, 3600, { failClosed: true }))) return "limited";

  const params = new URLSearchParams({ username, to: `+${msisdn}`, message: text });
  const sender = clean(process.env.AT_SENDER_ID);
  if (sender) params.set("from", sender);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { apiKey: key, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: params,
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });

      if (res.status >= 500 && attempt === 0) continue; // a temporary problem: try once more

      if (!res.ok) {
        console.error("sms failed", res.status);
        if (alert && (res.status === 401 || res.status === 403) && (await allow("sms-auth-alert", 1, 86400, { failClosed: true }))) {
          await alertOwner("The text message provider refused our login. Check AT_API_KEY and AT_USERNAME.");
        }
        return "failed";
      }

      // The provider answers "created" even when a message was not sent, so read each recipient's real status
      const json = (await res.json().catch(() => null)) as RecipientReply | null;
      const rec = json?.SMSMessageData?.Recipients?.[0];
      const code = Number(rec?.statusCode);
      if (rec && code >= 100 && code <= 102) return "sent";

      console.error("sms not sent:", rec?.status ?? "no recipient in the reply");
      if (alert && /balance/i.test(rec?.status ?? "") && (await allow("sms-balance-alert", 1, 86400, { failClosed: true }))) {
        await alertOwner("Text messages are not being sent: the Africa's Talking balance is too low. Top it up.");
      }
      return "failed";
    } catch (e) {
      if (attempt === 0) continue;
      console.error("sms error", e instanceof Error ? e.message : e);
      return "failed";
    }
  }
  return "failed";
}

// Same as before for every caller that does not care about the result
export async function sendSms(
  phone: string | null | undefined,
  message: string,
  opts: { alert?: boolean } = {}
): Promise<void> {
  await sendSmsChecked(phone, message, opts);
}