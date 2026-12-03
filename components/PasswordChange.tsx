"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { checkPassword, type CheckResult } from "@/lib/passwordCheck";
import Turnstile, { TURNSTILE_KEY } from "@/components/Turnstile";
import { Icon } from "@/components/AdminUI";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";
import { passwordRules as rules, passwordStrength as strength } from "@/lib/validate";



const BAR = ["#d1d5db", "#ef4444", "#f59e0b", "#84cc16", "#16a34a"];
const LABEL = ["", "Weak", "Fair", "Good", "Strong"];

const CHECK_MSG: Record<Exclude<CheckResult, "ok">, string> = {
  wrong: "Your current password is wrong.",
  limited: "Too many attempts. Please wait a few minutes and try again.",
  captcha: "The security check did not pass. Please try again.",
  network: "Network error. Check your internet connection and try again.",
};

function updateProblem(m: string): string {
  if (/reauth|recent|nonce/i.test(m)) return "For your safety, log out, sign in again, and then try once more.";
  if (/different from the old|same as the old|should be different/i.test(m)) return "The new password must be different from the current one.";
  if (/weak|easy to guess|pwned|breach|known/i.test(m)) return "That password has appeared in known data breaches. Please choose another.";
  return friendlyError(m);
}

function Field({
  value,
  onChange,
  placeholder,
  show,
  auto,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  show: boolean;
  auto: string;
}) {
  return (
    <div className="relative">
      <span className="absolute inset-y-0 left-0 w-12 flex items-center justify-center text-indigo-500 pointer-events-none">
        <Icon name="lock" className="w-5 h-5" />
      </span>
      <input
        className="w-full border-2 border-indigo-200 rounded-xl p-3 pl-12 bg-white"
        type={show ? "text" : "password"}
        autoComplete={auto}
        maxLength={200}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Switch({
  on,
  onChange,
  label,
  sub,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  sub?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="w-full flex items-center gap-3 text-left">
      <span className="flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        {sub && <span className="block text-xs text-gray-700">{sub}</span>}
      </span>
      <span className="relative w-11 h-6 rounded-full transition-colors shrink-0" style={{ background: on ? "#4338ca" : "#9ca3af" }}>
        <span
          className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full shadow transition-transform"
          style={{ background: "#ffffff", transform: on ? "translateX(20px)" : "translateX(0)" }}
        />
      </span>
    </button>
  );
}

export default function PasswordChange({ email, hasPassword = true }: { email: string; hasPassword?: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [others, setOthers] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<null | "created" | "changed">(null);
  const [msg, setMsg] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [capReset, setCapReset] = useState(0);

  const creating = !hasPassword; // a Google account setting its first password
  const checks = rules(next, email);
  const score = next ? strength(next) : 0;

  const submit = async () => {
    if (busy) return;
    setMsg("");

    if (!creating && !current) return setMsg("Enter your current password.");
    if (checks.some((c) => !c.ok)) return setMsg("The new password does not meet the rules below.");
    if (!creating && next === current) return setMsg("The new password must be different from the current one.");
    if (next !== again) return setMsg("The two new passwords do not match.");
    if (!creating && TURNSTILE_KEY && !captcha) return setMsg("Please wait for the security check to finish, then try again.");

    setBusy(true);

    // An account that already has a password must prove it knows it
    if (!creating) {
      const r = await checkPassword(email, current, captcha || undefined);
      setCaptcha("");
      setCapReset((n) => n + 1);
      if (r !== "ok") {
        setBusy(false);
        return setMsg(CHECK_MSG[r]);
      }
    }

    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) {
      setBusy(false);
      return setMsg(updateProblem(error.message));
    }

    if (others) await supabase.auth.signOut({ scope: "others" }).catch(() => undefined);

    setBusy(false);
    setCurrent("");
    setNext("");
    setAgain("");
    setResult(creating ? "created" : "changed");
    toast(creating ? "Password created" : others ? "Password changed. Other devices were signed out." : "Password changed", {
      tone: "ok",
      ms: 4500,
    });
  };

  if (result) {
    return (
      <section className="pop-in bg-white rounded-3xl shadow-xl p-6 text-center space-y-4 text-gray-900">
        <div className="relative mx-auto w-20 h-20">
          <span className="pulse-ring absolute inset-0 rounded-full bg-green-400/50" />
          <svg viewBox="0 0 52 52" className="relative w-20 h-20">
            <circle className="check-circle" cx="26" cy="26" r="25" fill="none" stroke="#16a34a" strokeWidth="3" />
            <path className="check-tick" d="M14 27l8 8 16-16" fill="none" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div>
          <h2 className="text-2xl font-extrabold">{result === "created" ? "Password created" : "Password changed"}</h2>
          <p className="text-sm text-gray-700 mt-1">
            {result === "created"
              ? `You can now log in with ${email} and your new password, as well as with Google.`
              : "Use your new password the next time you log in."}
          </p>
        </div>
        <Link href="/profile" className="btn-shine grad-bg block text-white font-bold rounded-2xl p-3.5 shadow-lg active:scale-[0.98]">
          Back to profile
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {creating && (
        <section className="bg-white rounded-2xl shadow p-4 flex items-start gap-3">
          <span className="text-indigo-600 mt-0.5">
            <Icon name="info" className="w-5 h-5" />
          </span>
          <div className="text-sm space-y-1">
            <p className="font-bold">You signed in with Google</p>
            <p className="text-gray-800">
              Your account has no password yet, and your Google password is never shared with us. Create one here to log in with {email} as well as with Google.
            </p>
          </div>
        </section>
      )}

      <section className="bg-white rounded-2xl shadow p-4 space-y-3">
        {!creating && <Field value={current} onChange={setCurrent} placeholder="Current password" show={show} auto="current-password" />}
        <Field value={next} onChange={setNext} placeholder={creating ? "Choose a password" : "New password"} show={show} auto="new-password" />

        {next && (
          <div className="slide-in space-y-2">
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-2 flex-1 rounded-full bg-indigo-100 overflow-hidden">
                  {i <= score && <div key={`${i}-${score}`} className="seg-in h-2 rounded-full" style={{ background: BAR[score] }} />}
                </div>
              ))}
            </div>
            <p className="text-xs font-bold" style={{ color: BAR[score] }}>
              {LABEL[score] || " "}
            </p>
            <ul className="grid gap-1.5">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm" style={{ opacity: c.ok ? 1 : 0.75 }}>
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2"
                    style={{ background: c.ok ? "#16a34a" : "transparent", borderColor: c.ok ? "#16a34a" : "#9ca3af", color: "#ffffff" }}
                  >
                    {c.ok && (
                      <span key="ok" className="pop-check">
                        <Icon name="tick" className="w-3 h-3" />
                      </span>
                    )}
                  </span>
                  {c.label}
                </li>
              ))}
            </ul>
          </div>
        )}

        <Field value={again} onChange={setAgain} placeholder="Repeat the password" show={show} auto="new-password" />
        {again && next !== again && <p className="slide-in text-xs font-semibold text-red-600">The passwords do not match yet.</p>}
      </section>

      <section className="bg-white rounded-2xl shadow p-4 space-y-4">
        <Switch on={show} onChange={setShow} label="Show passwords" />
        <Switch on={others} onChange={setOthers} label="Sign out my other devices" sub="Recommended. Keeps your account safe if a phone was lost." />
      </section>

      {!creating && <Turnstile onToken={setCaptcha} resetKey={capReset} />}

      {msg && (
        <p className="slide-in flex items-start gap-2 rounded-2xl bg-white shadow p-3 text-sm font-semibold text-red-700" style={{ borderLeft: "4px solid #dc2626" }}>
          <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
          {msg}
        </p>
      )}

      <button
        onClick={submit}
        disabled={busy}
        className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-4 shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {busy && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
        {busy ? "Saving..." : creating ? "Create password" : "Update password"}
      </button>
    </div>
  );
}