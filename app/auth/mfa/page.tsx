"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Brand from "@/components/Brand";
import Loader from "@/components/Loader";
import { Icon } from "@/components/AdminUI";

type F = { id: string; friendly_name?: string | null };

// Only ever go to a page inside this app
function safeNext(n: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/auth") ? n : "/admin";
}

function Challenge() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [factors, setFactors] = useState<F[]>([]);
  const [factorId, setFactorId] = useState("");
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) return router.replace("/login");
      const { data: lvl } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (lvl?.currentLevel === "aal2") return router.replace(next);
      const { data } = await supabase.auth.mfa.listFactors();
      if (!active) return;
      const list = (data?.totp ?? []) as F[];
      if (list.length === 0) return router.replace("/admin/security");
      setFactors(list);
      setFactorId(list[0].id);
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [router, next]);

  const verify = async (value: string) => {
    if (busy || value.length !== 6 || !factorId) return;
    setBusy(true);
    setErr("");
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: value });
    if (error) {
      setBusy(false);
      setCode("");
      setErr(
        /rate|too many/i.test(error.message)
          ? "Too many attempts. Wait a minute and try again."
          : "That code is not right, or it has expired. Wait for the next code and try again."
      );
      input.current?.focus();
      return;
    }
    router.replace(next);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    window.location.replace("/login");
  };

  if (!ready) return <Loader full />;

  return (
    <main className="min-h-dvh relative overflow-hidden" style={{ background: "var(--bg)" }}>
      <div className="aurora pointer-events-none" />
      <div className="relative z-10 mx-auto max-w-sm px-4 min-h-dvh flex flex-col items-center justify-center gap-5 py-8">
        <Brand />

        <div className="w-full bg-white rounded-3xl shadow-xl overflow-hidden text-gray-900 pop-in">
          <div className="h-1.5 grad-bg" />
          <div className="p-6 space-y-5">
            <div className="text-center space-y-3">
              <span
                className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: "color-mix(in srgb, #4338ca 14%, var(--surface))", color: "#4338ca" }}
              >
                <Icon name="shield" className="w-7 h-7" size={28} />
              </span>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">Two-step sign-in</h1>
                <p className="text-sm text-gray-700 mt-1">Open your authenticator app and type the 6-digit code for KEY AND GO.</p>
              </div>
            </div>

            {factors.length > 1 && (
              <div className="grid gap-1.5">
                {factors.map((f, i) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFactorId(f.id)}
                    className={`rounded-xl border-2 px-3 py-2 text-sm font-bold text-left ${
                      factorId === f.id ? "border-indigo-600 bg-indigo-50" : "border-indigo-100"
                    }`}
                  >
                    {f.friendly_name || `Device ${i + 1}`}
                  </button>
                ))}
              </div>
            )}

            <input
              ref={input}
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              aria-label="6-digit code"
              disabled={busy}
              className="w-full border-2 border-indigo-200 rounded-2xl p-4 text-center text-3xl font-extrabold tracking-[0.4em] bg-white"
              value={code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setCode(v);
                setErr("");
                if (v.length === 6) void verify(v);
              }}
            />

            {err && (
              <p className="slide-in flex items-start gap-2 rounded-xl bg-red-50 text-red-700 text-sm font-semibold p-3">
                <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
                {err}
              </p>
            )}

            <button
              onClick={() => void verify(code)}
              disabled={busy || code.length !== 6}
              className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-4 shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {busy && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
              {busy ? "Checking..." : "Confirm"}
            </button>

            <button onClick={logout} className="w-full text-sm font-bold text-gray-700">
              Log out
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function MfaPage() {
  return (
    <Suspense fallback={null}>
      <Challenge />
    </Suspense>
  );
}