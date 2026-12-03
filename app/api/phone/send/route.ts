import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { allow } from "@/lib/ratelimit";
import { sendSmsChecked } from "@/lib/sms";
import { toMsisdn } from "@/lib/phone";
import { devCodesAllowed, hashCode, makeCode, OTP_MINUTES } from "@/lib/otp";
import { logServerError, recordError } from "@/lib/logError";

const fail = (error: string, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error, ...extra }, { status });

export async function POST(req: Request) {
  // 1. Who is asking
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return fail("Please log in again.", 401);
  const { data: u } = await supabaseAdmin.auth.getUser(token);
  const user = u.user;
  if (!user) return fail("Please log in again.", 401);

  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (
    !(await allow(`otp-user:${user.id}`, 5, 3600, { failClosed: true })) ||
    !(await allow(`otp-ip:${ip}`, 15, 3600, { failClosed: true }))
  ) {
    return fail("Too many codes were requested. Please wait a while and try again.", 429);
  }

  // 2. Their profile
  const { data: p } = await supabaseAdmin
    .from("profiles")
    .select("role,phone,phone_verified_at,suspended")
    .eq("id", user.id)
    .maybeSingle();
  if (!p) return fail("Account not found.", 404);
  if (p.suspended) return fail("Your account is suspended. Please contact support.", 403);
  if (p.role === "admin" || p.phone_verified_at) return NextResponse.json({ verified: true });

  const msisdn = toMsisdn(p.phone);
  if (!msisdn) {
    return fail("The number on your profile is not a valid Kenyan mobile number. Fix it in Edit profile.", 400);
  }
  const phone = `+${msisdn}`;

  // 3. Nobody can use us to text a stranger over and over
  if (!(await allow(`otp-phone:${msisdn}`, 3, 3600, { failClosed: true }))) {
    return fail("Too many codes were sent to this number. Please wait a while.", 429);
  }

  // 4. Make the code. Only a keyed hash is stored.
  let code: string;
  let hash: string;
  try {
    code = makeCode();
    hash = hashCode(user.id, phone, code);
  } catch (e) {
    await recordError({ source: "server", message: `URGENT: phone verification is not set up: ${e instanceof Error ? e.message : e}`, path: "phone/send" });
    return fail("Verification is not available right now. Please try again later.", 503);
  }

  const { data: issued, error: issueErr } = await supabaseAdmin.rpc("phone_otp_issue", {
    p_user: user.id,
    p_phone: phone,
    p_hash: hash,
    p_minutes: OTP_MINUTES,
  });
  if (issueErr) {
    await logServerError("phone/send (issue)", new Error(issueErr.message));
    return fail("Could not send the code. Please try again.", 500);
  }
  const res = issued as { ok?: boolean; wait?: number } | null;
  if (!res?.ok) {
    const wait = Number(res?.wait ?? 60);
    return fail(`Please wait ${wait} seconds before asking for a new code.`, 429, { wait });
  }

  // 5. Test mode: no text is sent, the code is shown on screen (sandbox only)
  if (devCodesAllowed()) {
    return NextResponse.json({ ok: true, expiresIn: OTP_MINUTES * 60, devCode: code });
  }

  // 6. Send it. The last line lets Android phones fill the code in by themselves.
  const base = (process.env.APP_BASE_URL ?? "").replace(/\/$/, "");
  let host = "";
  try {
    host = base ? new URL(base).host : "";
  } catch {
    // no auto-fill line, the code still works
  }
  const text = `KEY AND GO: ${code} is your verification code. It expires in ${OTP_MINUTES} minutes. Never share it.${host ? `\n\n@${host} #${code}` : ""}`;
  const result = await sendSmsChecked(phone, text, { keepNewlines: true });

  if (result !== "sent") {
    await supabaseAdmin.rpc("phone_otp_clear", { p_user: user.id }); // so they can ask again straight away
    if (result === "skipped") {
      await recordError({ source: "server", message: "URGENT: verification codes cannot be sent because text messages are not configured", path: "phone/send" });
    }
    return fail(
      result === "limited" ? "We cannot send more texts right now. Please try again later." : "Could not send the code. Please check your number and try again.",
      result === "limited" ? 429 : 502
    );
  }

  return NextResponse.json({ ok: true, expiresIn: OTP_MINUTES * 60 });
}