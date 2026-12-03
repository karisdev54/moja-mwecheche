import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { allow } from "@/lib/ratelimit";
import { readJson } from "@/lib/safe-input";
import { logServerError } from "@/lib/logError";

type Body = { confirm?: unknown; password?: unknown; captchaToken?: unknown };

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const RECENT_MS = 15 * 60 * 1000; // a Google-only account must have signed in this recently

// Removes every file the person uploaded, and tells us if any are left
async function removeFiles(userId: string): Promise<string[]> {
  const left: string[] = [];
  for (const bucket of ["avatars", "driver-docs"]) {
    for (let round = 0; round < 5; round++) {
      const { data: files, error } = await supabaseAdmin.storage.from(bucket).list(userId, { limit: 1000 });
      if (error) {
        left.push(bucket);
        break;
      }
      if (!files || files.length === 0) break;
      const { error: rm } = await supabaseAdmin.storage.from(bucket).remove(files.map((f) => `${userId}/${f.name}`));
      if (rm) {
        left.push(bucket);
        break;
      }
    }
  }
  return left;
}

export async function POST(req: Request) {
  // 1. Who is asking
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return fail("Please log in again.", 401);
  const { data: u } = await supabaseAdmin.auth.getUser(token);
  const user = u.user;
  if (!user) return fail("Please log in again.", 401);

  if (!(await allow(`delete:${user.id}`, 5, 3600))) return fail("Too many attempts. Please try again later.", 429);

  // 2. What they sent
  const body = await readJson<Body>(req, 3000);
  if (!body || body.confirm !== "DELETE") return fail("Type DELETE to confirm.", 400);
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length > 200) return fail("Invalid request.", 400);
  const captcha = typeof body.captchaToken === "string" && body.captchaToken.length <= 4000 ? body.captchaToken : undefined;

  // 3. Admin accounts can never be deleted
  const { data: p } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (p?.role === "admin") return fail("Admin accounts cannot be deleted.", 403);

  // 4. Prove it is really them. If we cannot tell whether they have a password, we stop: never skip the check.
  const { data: hasPw, error: pwErr } = await supabaseAdmin.rpc("has_password_for", { p_user: user.id });
  if (pwErr || typeof hasPw !== "boolean") {
    await logServerError("account/delete (password check)", new Error(pwErr?.message ?? "has_password_for returned nothing"));
    return fail("Could not verify your account right now. Please try again.", 503);
  }

  if (hasPw) {
    if (!password) return fail("Enter your password.", 400);
    if (!user.email) return fail("Your account has no email address. Please contact support.", 400);

    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const { error } = await anon.auth.signInWithPassword({
      email: user.email,
      password,
      options: { captchaToken: captcha },
    });
    if (error) {
      if (/captcha/i.test(error.message)) return fail("The security check did not pass. Please try again.", 400);
      if (/rate|too many/i.test(error.message)) return fail("Too many attempts. Please wait a few minutes.", 429);
      return fail("Your password is wrong.", 403);
    }
  } else {
    // A Google-only account has no password to check, so it must have signed in a moment ago
    const last = user.last_sign_in_at ? new Date(user.last_sign_in_at).getTime() : 0;
    if (Date.now() - last > RECENT_MS) {
      return fail("For your safety, log out, sign in again with Google, and then delete your account.", 403);
    }
  }

  // 5. Refuses, with the reasons, if money is still unsettled
  const { error: prep } = await supabaseAdmin.rpc("prepare_account_deletion", { p_user: user.id });
  if (prep) return fail(prep.message, 409);

  // 6. Remove the files first. If any cannot be removed, stop here, so documents are never left behind.
  const left = await removeFiles(user.id);
  if (left.length > 0) {
    await logServerError("account/delete (files)", new Error(`Could not remove files in: ${left.join(", ")}`));
    return fail("We could not remove all of your files, so nothing was deleted. Please try again.", 500);
  }

  // 7. Finally remove the login. Their profile, documents and car details go with it.
  const { error: del } = await supabaseAdmin.auth.admin.deleteUser(user.id);
  if (del) {
    await logServerError("account/delete (user)", new Error(del.message));
    return fail("Could not finish deleting. Please try again.", 500);
  }
  return NextResponse.json({ ok: true });
}