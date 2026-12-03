import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { allow } from "@/lib/ratelimit";
import { aalFromToken } from "@/lib/aal";
import { readJson } from "@/lib/safe-input";
import { logServerError } from "@/lib/logError";
import { sendSms } from "@/lib/sms";

type Body = { name?: unknown; email?: unknown; password?: unknown };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COMMON = [
  "password", "password1", "password123", "1234567890", "12345678910", "qwertyuiop", "qwerty12345",
  "iloveyou123", "admin12345", "welcome123", "letmein123", "passw0rd123",
];

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// A name that other people will see, so no links, symbols or spreadsheet formulas
function nameProblem(n: string): string | null {
  if (n.length < 2 || n.length > 60) return "Enter the person's name (2 to 60 characters).";
  if (/^[=+@-]/.test(n) || /https?:|www\.|\.(com|net|org|io|xyz|top|me|ke)\b/i.test(n) || /[<>{}\\/;:@]/.test(n)) {
    return "The name must be a real name, without links or symbols.";
  }
  return null;
}

export async function POST(req: Request) {
  // 1. Who is asking
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return fail("Please log in again.", 401);
  const { data: u } = await supabaseAdmin.auth.getUser(token);
  const me = u.user;
  if (!me) return fail("Please log in again.", 401);

  // Only an active admin may create another admin
  const { data: p } = await supabaseAdmin.from("profiles").select("role,suspended").eq("id", me.id).maybeSingle();
  if (p?.role !== "admin" || p.suspended) return fail("Not allowed.", 403);

  const { data: mfaOn } = await supabaseAdmin.rpc("mfa_required");
  if (mfaOn === true && aalFromToken(token) !== "aal2") return fail("Confirm your authenticator code first.", 403);

  // A few per hour, and a hard daily cap, so one taken-over admin account cannot build an army of admins
  if (!(await allow(`create-admin:${me.id}`, 5, 3600))) return fail("Too many attempts. Please try again later.", 429);
  if (!(await allow("create-admin-all", 20, 86400))) return fail("The daily limit for new admins was reached.", 429);

  // 2. What they sent
  const body = await readJson<Body>(req, 3000);
  if (!body) return fail("Invalid request.", 400);

  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const np = nameProblem(name);
  if (np) return fail(np, 400);
  if (email.length > 200 || !EMAIL.test(email)) return fail("Enter a valid email address.", 400);

  // Optional: only allow addresses at your own domains, so a typo can never give a stranger an admin account
  const domains = (process.env.ADMIN_EMAIL_DOMAINS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (domains.length > 0 && !domains.includes(email.split("@")[1])) {
    return fail("Admins must use an email address from an approved domain.", 400);
  }

  if (password.length < 10 || password.length > 200 || !/[a-z]/i.test(password) || !/\d/.test(password)) {
    return fail("The password needs 10 to 200 characters, with letters and numbers.", 400);
  }
  const local = email.split("@")[0];
  if (local.length >= 3 && password.toLowerCase().includes(local)) return fail("The password must not contain the email name.", 400);
  if (COMMON.includes(password.toLowerCase())) return fail("That password is too common. Choose another.", 400);

  // 3. Create the account
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name, role: "customer" },
  });
  if (error || !data.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? "");
    if (!taken) await logServerError("admin/create (createUser)", new Error(error?.message ?? "no user returned"));
    return fail(
      taken ? "That email already has an account. To promote an existing user, use the SQL editor." : "Could not create the account.",
      taken ? 409 : 400
    );
  }

  const { error: roleErr } = await supabaseAdmin.rpc("make_admin", { p_user: data.user.id, p_by: me.id });
  if (roleErr) {
    await logServerError("admin/create (make_admin)", new Error(roleErr.message));
    const { error: undo } = await supabaseAdmin.auth.admin.deleteUser(data.user.id); // do not leave a half-made account behind
    if (undo) await logServerError("admin/create (cleanup)", new Error(undo.message));
    return fail("Could not set the admin role. Nothing was created.", 500);
  }

  // 4. Tell the owner. A new admin is the most powerful thing that can happen in the app.
  const alertPhone = process.env.ADMIN_ALERT_PHONE;
  if (alertPhone) {
    await sendSms(alertPhone, `KEY AND GO: a new admin account (${email.slice(0, 50)}) was created by ${(me.email ?? "an admin").slice(0, 50)}.`);
  }

  return NextResponse.json({ ok: true });
}