"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Brand from "@/components/Brand";
import Loader from "@/components/Loader";
import { Icon } from "@/components/AdminUI";
import { toLocal, toMsisdn } from "@/lib/phone";
import { onlyPath } from "@/lib/safe-input";
import { friendlyError } from "@/lib/net";
import { forgetThisDevice } from "@/lib/push";
import { phoneOk, phoneRequired } from "@/lib/phoneGate";
import { toast } from "@/lib/toast";

type Reply = { ok?: boolean; verified?: boolean; error?: string; wait?: number; devCode?: string; expired?: boolean };
type Phase = "loading" | "ready" | "sent" | "done";

async function call(path: string, body: unknown): Promise<{ status: number; json: Reply } | null> {
  const { data: s } = await supabase.auth.getSession();
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.session?.access_token}` },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res) return null;
  return { status: res.status, json: (await res.json().catch(() => ({}))) as Reply };
}

function Verify() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = onlyPath(params.get("next"), "/dashboard");
  const next = raw.startsWith("/verify-phone") || raw.startsWith("/auth") || raw.startsWith("/login") ? "/dashboard" : raw;

  const [phase, setPhase] = useState<Phase>("loading");
  const [shown, setShown] = useState("");
  const [uid, setUid] = useState("");
  const [role, setRole] = useState("customer");
  const [required, setRequired] = useState(true);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);
  const [devCode, setDevCode] = useState("");
  const [leaving, setLeaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) return router.replace("/login");
      const [{ data: p }, need] = await Promise.all([
        supabase.from("profiles").select("role,phone,phone_verified_at").eq("id", s.session.user.id).maybeSingle(),
        phoneRequired(),
      ]);
      if (!active) return;
      if (!p) return router.replace("/login");
      if (p.role === "admin" || p.phone_verified_at) {
        phoneOk(s.session.user.id);
        return router.replace(next);
      }
      const m = toMsisdn(p.phone);
      setShown(m ? toLocal(m) : p.phone ?? "");
      setUid(s.session.user.id);
      setRole(p.role ?? "customer");
      setRequired(need);
      setPhase("ready");
    })();
    return () => {
      active = false;
    };
  }, [router, next]);

  // The "send again" countdown
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async () => {
    if (busy || wait > 0) return;
    setBusy(true);
    setError("");
    setCode("");
    const r = await call("/api/phone/send", {});
    setBusy(false);
    if (!r) return setError("Network error. Check your internet connection and try again.");

    if (r.json.verified) {
      phoneOk(uid);
      return router.replace(next);
    }
    if (r.status !== 200 || !r.json.ok) {
      if (r.json.wait) setWait(r.json.wait);
      return setError(friendlyError(r.json.error ?? "Could not send the code."));
    }
    setDevCode(r.json.devCode ?? "");
    setWait(60);
    setPhase("sent");
    setTimeout(() => input.current?.focus(), 50);
  };

  const verify = useCallback(
    async (value: string) => {
      if (busy || !/^\d{6}$/.test(value)) return;
      setBusy(true);
      setError("");
      const r = await call("/api/phone/verify", { code: value });
      setBusy(false);
      if (!r) return setError("Network error. Check your internet connection and try again.");

      if (r.status === 200 && r.json.ok) {
        phoneOk(uid);
        setPhase("done");
        toast("Phone number verified", { tone: "ok" });
        setTimeout(() => router.replace(next), 1200);
        return;
      }
      setCode("");
      setError(friendlyError(r.json.error ?? "That code is not right."));
      if (r.json.expired) {
        setPhase("ready");
        setWait(0);
      } else {
        input.current?.focus();
      }
    },
    [busy, uid, router, next]
  );

  // Android Chrome can read the code from the text message by itself
  useEffect(() => {
    if (phase !== "sent" || !("OTPCredential" in window)) return;
    const ac = new AbortController();
    (navigator.credentials.get({ otp: { transport: ["sms"] }, signal: ac.signal } as unknown as CredentialRequestOptions) as Promise<unknown>)
      .then((c) => {
        const got = (c as { code?: string } | null)?.code;
        if (got && /^\d{6}$/.test(got)) {
          setCode(got);
          void verify(got);
        }
      })
      .catch(() => undefined);
    return () => ac.abort();
  }, [phase, verify]);

  const backspace = () => {
    setCode((c) => c.slice(0, -1));
    setError("");
    input.current?.focus();
  };

  const logout = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await forgetThisDevice();
      await supabase.auth.signOut();
    } finally {
      window.location.replace("/login");
    }
  };

  if (phase === "loading") return <Loader full />;

  const locked = role === "driver" ? ["Go online", "Accept jobs", "Request payouts"] : ["Book a driver", "Pay for a booking"];

  return (
    <main className="min-h-dvh relative overflow-hidden" style={{ background: "var(--bg)" }}>
      <div className="aurora pointer-events-none" />
      <div className="relative z-10 mx-auto max-w-sm px-4 min-h-dvh flex flex-col items-center justify-center gap-5 py-8">
        <div className="w-full flex items-center justify-between gap-3">
          <Link
            href={required ? "/profile" : next}
            className="inline-flex items-center gap-1.5 glass rounded-full px-3.5 py-2 text-sm font-semibold active:scale-95"
          >
            <Icon name="back" className="w-4 h-4" />
            {required ? "Profile" : "Back"}
          </Link>
          <button
            onClick={logout}
            disabled={leaving}
            className="inline-flex items-center gap-1.5 glass rounded-full px-3.5 py-2 text-sm font-semibold active:scale-95 disabled:opacity-60"
          >
            {leaving ? (
              <span className="w-3.5 h-3.5 rounded-full border-2 border-indigo-200 border-t-indigo-700 animate-spin" />
            ) : (
              <Icon name="logout" className="w-4 h-4" />
            )}
            {leaving ? "Signing out..." : "Log out"}
          </button>
        </div>

        <Brand />

        <div className="w-full bg-white rounded-3xl shadow-xl overflow-hidden text-gray-900 pop-in">
          <div className="h-1.5 grad-bg" />
          <div className="p-6 space-y-5">
            {phase === "done" ? (
              <div className="text-center space-y-3 py-2">
                <div className="relative mx-auto w-20 h-20">
                  <span className="pulse-ring absolute inset-0 rounded-full bg-green-400/50" />
                  <svg viewBox="0 0 52 52" className="relative w-20 h-20">
                    <circle className="check-circle" cx="26" cy="26" r="25" fill="none" stroke="#16a34a" strokeWidth="3" />
                    <path className="check-tick" d="M14 27l8 8 16-16" fill="none" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h1 className="text-2xl font-extrabold">Phone verified</h1>
                <p className="text-sm text-gray-700">Taking you to the app...</p>
              </div>
            ) : (
              <>
                <div className="text-center space-y-3">
                  <span
                    className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: "color-mix(in srgb, #4338ca 14%, var(--surface))", color: "#4338ca" }}
                  >
                    <Icon name="phone" className="w-7 h-7" size={28} />
                  </span>
                  <div>
                    <h1 className="text-2xl font-extrabold tracking-tight">Verify your phone</h1>
                    <p className="text-sm text-gray-700 mt-1">
                      {phase === "sent" ? (
                        <>We sent a 6-digit code to <b>{shown}</b>.</>
                      ) : (
                        <>We will text a 6-digit code to <b>{shown}</b>, so we know the number is yours.</>
                      )}
                    </p>
                  </div>
                </div>

                {required ? (
                  <div className="rounded-2xl bg-indigo-50 border border-indigo-100 p-3 space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-700">Until you verify, you cannot</p>
                    <ul className="grid gap-1">
                      {locked.map((l) => (
                        <li key={l} className="flex items-center gap-2 text-sm">
                          <span className="text-indigo-600">
                            <Icon name="lock" className="w-3.5 h-3.5" size={14} />
                          </span>
                          {l}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm font-semibold p-3">
                    <Icon name="info" className="w-4 h-4 mt-0.5 shrink-0" />
                    Verification is optional right now. You can skip it, and verify later from Edit profile.
                  </p>
                )}

                {devCode && phase === "sent" && (
                  <p className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm font-semibold p-3">
                    <Icon name="info" className="w-4 h-4 mt-0.5 shrink-0" />
                    Test mode: no text was sent. Your code is <span className="font-extrabold tracking-widest">{devCode}</span>.
                  </p>
                )}

                {phase === "sent" && (
                  <div className="relative">
                    <input
                      ref={input}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      aria-label="6-digit code"
                      disabled={busy}
                      className="w-full border-2 border-indigo-200 rounded-2xl p-4 px-14 text-center text-3xl font-extrabold tracking-[0.35em] bg-white"
                      value={code}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                        setCode(v);
                        setError("");
                        if (v.length === 6) void verify(v);
                      }}
                    />
                    <button
                      type="button"
                      onClick={backspace}
                      disabled={busy || code.length === 0}
                      aria-label="Delete the last digit"
                      className="absolute inset-y-0 right-0 w-14 flex items-center justify-center text-gray-700 disabled:opacity-30 active:scale-90 transition-transform"
                    >
                      <Icon name="backspace" className="w-6 h-6" />
                    </button>
                  </div>
                )}

                {error && (
                  <p className="slide-in flex items-start gap-2 rounded-xl bg-red-50 text-red-700 text-sm font-semibold p-3">
                    <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
                    {error}
                  </p>
                )}

                {phase === "ready" ? (
                  <button
                    onClick={send}
                    disabled={busy || wait > 0}
                    className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-4 shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {busy && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                    {busy ? "Sending..." : wait > 0 ? `Wait ${wait}s` : "Send code"}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      onClick={() => void verify(code)}
                      disabled={busy || code.length !== 6}
                      className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-4 shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {busy && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                      {busy ? "Checking..." : "Verify"}
                    </button>
                    <button
                      onClick={send}
                      disabled={busy || wait > 0}
                      className="w-full bg-white border-2 border-indigo-200 font-bold rounded-2xl p-3 disabled:opacity-60 active:scale-[0.98]"
                    >
                      {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
                    </button>
                  </div>
                )}

                {!required && (
                  <button onClick={() => router.replace(next)} className="w-full text-sm font-bold text-indigo-700">
                    Skip for now
                  </button>
                )}

                <p className="text-center text-sm text-gray-700">
                  Wrong number?{" "}
                  <Link href="/profile/edit" className="font-bold underline text-indigo-700">
                    Change it
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function VerifyPhonePage() {
  return (
    <Suspense fallback={<Loader full />}>
      <Verify />
    </Suspense>
  );
}