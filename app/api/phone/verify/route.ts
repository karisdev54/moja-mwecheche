import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { allow } from "@/lib/ratelimit";
import { safeEqual } from "@/lib/safe";
import { readJson } from "@/lib/safe-input";
import { hashCode, OTP_MAX_TRIES } from "@/lib/otp";
import { logServerError } from "@/lib/logError";

type Body = { code?: unknown };

const fail = (error: string, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error, ...extra }, { status });

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return fail("Please log in again.", 401);
  const { data: u } = await supabaseAdmin.auth.getUser(token);
  const user = u.user;
  if (!user) return fail("Please log in again.", 401);

  if (!(await allow(`otp-verify:${user.id}`, 20, 3600))) {
    return fail("Too many attempts. Please wait a while and ask for a new code.", 429);
  }

  const body = await readJson<Body>(req, 500);
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return fail("Enter the 6-digit code.", 400);

  const { data: p } = await supabaseAdmin
    .from("profiles")
    .select("role,phone,phone_verified_at")
    .eq("id", user.id)
    .maybeSingle();
  if (!p) return fail("Account not found.", 404);
  if (p.role === "admin" || p.phone_verified_at) return NextResponse.json({ ok: true });

  const { data: row } = await supabaseAdmin
    .from("phone_verifications")
    .select("phone,code_hash,attempts,expires_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!row) return fail("Ask for a new code first.", 400, { expired: true });

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await supabaseAdmin.rpc("phone_otp_clear", { p_user: user.id });
    return fail("That code has expired. Ask for a new one.", 400, { expired: true });
  }
  if (row.attempts >= OTP_MAX_TRIES) {
    await supabaseAdmin.rpc("phone_otp_clear", { p_user: user.id });
    return fail("Too many wrong codes. Ask for a new one.", 429, { expired: true });
  }
  if (p.phone !== row.phone) {
    await supabaseAdmin.rpc("phone_otp_clear", { p_user: user.id });
    return fail("Your phone number changed. Ask for a new code.", 409, { expired: true });
  }

  let right = false;
  try {
    right = safeEqual(hashCode(user.id, row.phone, code), row.code_hash);
  } catch (e) {
    await logServerError("phone/verify (hash)", e);
    return fail("Verification is not available right now. Please try again later.", 503);
  }

  if (!right) {
    const { data: tries } = await supabaseAdmin.rpc("phone_otp_fail", { p_user: user.id });
    const used = Number(tries ?? OTP_MAX_TRIES);
    const left = Math.max(0, OTP_MAX_TRIES - used);
    if (left === 0) {
      await supabaseAdmin.rpc("phone_otp_clear", { p_user: user.id });
      return fail("Too many wrong codes. Ask for a new one.", 429, { expired: true });
    }
    return fail(`That code is not right. ${left} ${left === 1 ? "try" : "tries"} left.`, 400, { triesLeft: left });
  }

  const { data: done, error } = await supabaseAdmin.rpc("mark_phone_verified", { p_user: user.id, p_phone: row.phone });
  if (error || done !== true) {
    await logServerError("phone/verify (mark)", new Error(error?.message ?? "the profile did not match"));
    return fail("Could not finish verifying. Please try again.", 500);
  }
  await supabaseAdmin.rpc("phone_otp_clear", { p_user: user.id });
  return NextResponse.json({ ok: true });
}