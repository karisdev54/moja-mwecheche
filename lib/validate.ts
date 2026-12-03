import { toMsisdn } from "./phone";

/* ---------- Email ---------- */

export const isEmail = (v: string) => v.length <= 200 && !/\.\./.test(v) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

export function emailProblem(v: string): string | null {
  if (!v.trim()) return "Enter your email.";
  return isEmail(v) ? null : "Enter a valid email, like name@example.com.";
}

/* ---------- Names ---------- */

// Hidden and direction-flipping characters are removed, the same way the database does it
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
const CONTROL = /[\u0000-\u001F\u007F]/g;

export const cleanName = (v: string) => v.replace(INVISIBLE, "").replace(CONTROL, " ").trim().replace(/\s+/g, " ");

const LINKISH = /https?:|www\.|\.(com|net|org|io|xyz|top|me|ke)\b/i;

export function nameProblem(v: string): string | null {
  const n = cleanName(v);
  if (!n) return "Enter your full name.";
  if (n.length < 3) return "That name is too short.";
  if (n.length > 60) return "That name is too long.";
  if (!/^\p{L}[\p{L}\s'.-]*$/u.test(n)) return "Use letters, spaces, apostrophes, dots and hyphens only.";
  if (LINKISH.test(n)) return "Enter your real name, without links.";
  if (!n.includes(" ")) return "Enter your first and last name.";
  return null;
}
export const hasLink = (v: string) => LINKISH.test(v);

// Admins don't need a first and last name, but the same safety rules apply
export function simpleNameProblem(v: string): string | null {
  const n = cleanName(v);
  if (n.length < 2) return "Enter your name.";
  if (n.length > 60) return "That name is too long.";
  if (hasLink(n) || /^[=+@-]/.test(n)) return "Enter your real name, without links or symbols.";
  return null;
}

// The short "about you" line
export function quoteProblem(v: string): string | null {
  const q = cleanName(v);
  if (!q) return null;
  if (q.length > 140) return "Keep it under 140 characters.";
  if (hasLink(q)) return "Links are not allowed in this line.";
  return null;
}
/* ---------- Phone: one rule everywhere (see lib/phone.ts) ---------- */

// Kenyan numbers typed any way become +2547xxxxxxxx
export function normalizePhone(v: string): string | null {
  const m = toMsisdn(v);
  return m ? `+${m}` : null;
}

export function phoneProblem(v: string): string | null {
  if (!v.trim()) return "Enter your phone number.";
  return normalizePhone(v) ? null : "Enter a valid Kenyan mobile number, e.g. 0712 345 678.";
}

/* ---------- Passwords ---------- */

export const COMMON_PASSWORDS = [
  "password", "password1", "password12", "password123", "12345678", "123456789", "1234567890", "12345678a",
  "qwerty123", "qwerty12345", "qwertyuiop", "1q2w3e4r", "iloveyou", "iloveyou1", "11111111", "00000000",
  "abc12345", "welcome1", "welcome123", "admin123", "admin1234", "letmein1", "letmein123", "passw0rd",
  "kenya2024", "kenya2025", "kenya2026", "nairobi123", "mombasa123",
];

export type PasswordCheck = { ok: boolean; label: string };

export function passwordRules(pw: string, email = ""): PasswordCheck[] {
  const local = email.split("@")[0].toLowerCase();
  return [
    { ok: pw.length >= 8 && pw.length <= 200, label: "At least 8 characters" },
    { ok: /[a-z]/i.test(pw) && /\d/.test(pw), label: "A mix of letters and numbers" },
    { ok: !COMMON_PASSWORDS.includes(pw.toLowerCase()) && !/^(.)\1+$/.test(pw), label: "Not a common password" },
    { ok: local.length < 3 || !pw.toLowerCase().includes(local), label: "Does not contain your email name" },
  ];
}

export function passwordStrength(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

// loginOnly: when logging in we never judge the password, we only need it to be there
export function passwordProblem(v: string, loginOnly: boolean, email = ""): string | null {
  if (!v) return "Enter your password.";
  if (v.length > 200) return "That password is too long.";
  if (loginOnly) return null;
  if (v.length < 8) return "Use at least 8 characters.";
  if (!/[a-z]/i.test(v) || !/\d/.test(v)) return "Use a mix of letters and numbers.";
  if (COMMON_PASSWORDS.includes(v.toLowerCase()) || /^(.)\1+$/.test(v)) return "That password is too easy to guess. Try another.";
  if (!passwordRules(v, email)[3].ok) return "The password must not contain your email name.";
  return null;
}

/* ---------- Database messages in plain language ---------- */

export function friendlyDbError(msg: string, code?: string): string {
  if (code === "23505" || /profiles_phone_unique|duplicate key|already registered/i.test(msg)) {
    return "That phone number is already used by another account.";
  }
  if (/valid Kenyan phone/i.test(msg)) return "Enter a valid Kenyan number, e.g. 0712 345 678.";
  if (/real name, without links/i.test(msg)) return "Enter your real name, without links or symbols.";
  if (/links are not allowed/i.test(msg)) return "Links are not allowed here.";
  if (/too often/i.test(msg)) return "You are doing that too often. Please wait a while and try again.";
  if (/verify your phone/i.test(msg)) return "Please verify your phone number first.";
  return msg;
}

/* ---------- Number plates: letters and numbers only, 5 to 8 characters, e.g. KDA 123A ---------- */

export function normalizePlate(v: string): string | null {
  const s = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return s.length >= 5 && s.length <= 8 && /[A-Z]/.test(s) && /\d/.test(s) ? s : null;
}

export function formatPlate(v: string | null | undefined): string {
  if (!v) return "";
  const m = v.match(/^([A-Z]{3,4})(\d{3})([A-Z]?)$/);
  return m ? `${m[1]} ${m[2]}${m[3]}` : v;
}

export function plateProblem(v: string): string | null {
  if (!v.trim()) return "Enter your number plate.";
  return normalizePlate(v) ? null : "Enter a valid number plate, e.g. KDA 123A.";
}