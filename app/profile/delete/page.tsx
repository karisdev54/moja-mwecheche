"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Loader from "@/components/Loader";
import Turnstile, { TURNSTILE_KEY } from "@/components/Turnstile";
import { Icon, PageHeader, Tile } from "@/components/AdminUI";
import { confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";

type Blocker = { code: string; message: string };

const ERASED = [
  "Your login, name, phone and email",
  "Your profile picture and car details",
  "Your ID documents and vehicle documents",
  "Your ratings and reports",
];

export default function DeleteAccountPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [blockers, setBlockers] = useState<Blocker[]>([]);
  const [hasPassword, setHasPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signInAgain, setSignInAgain] = useState(false);
  const [tick, setTick] = useState(0);
  const [captcha, setCaptcha] = useState("");
  const [capReset, setCapReset] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        router.replace("/login");
        return;
      }
      const { data: p } = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
      if (!active) return;
      if (p?.role === "admin") {
        router.replace("/profile");
        return;
      }

      const [b, h] = await Promise.all([supabase.rpc("my_delete_blockers"), supabase.rpc("my_has_password")]);
      if (!active) return;

      // If we cannot tell what blocks deletion, say so, rather than showing a delete button as if nothing did
      const failure = b.error ?? h.error;
      if (failure) {
        setLoadError(friendlyError(failure.message));
        setReady(true);
        return;
      }
      setLoadError("");
      setHasPassword(h.data === true);
      setBlockers((b.data ?? []) as Blocker[]);
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [router, tick]);

  const recheck = () => {
    setReady(false);
    setTick((t) => t + 1);
  };

  const signInAgainNow = async () => {
    await supabase.auth.signOut();
    window.location.replace("/login");
  };

  const remove = async () => {
    if (busy) return;
    setError("");
    setSignInAgain(false);
    if (typed.trim().toUpperCase() !== "DELETE") return setError("Type the word DELETE to confirm.");
    if (hasPassword && !password) return setError("Enter your password.");
    if (hasPassword && TURNSTILE_KEY && !captcha) {
      return setError("Please wait for the security check to finish, then try again.");
    }

    const ok = await confirmDialog({
      title: "Delete your account forever?",
      message: "This cannot be undone. Your profile, photos, documents and car details will be erased, and you will be signed out.",
      confirmText: "Yes, delete everything",
      cancelText: "Keep my account",
      danger: true,
    });
    if (!ok) return;

    setBusy(true);
    const { data: s } = await supabase.auth.getSession();
    const res = await fetch("/api/account/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.session?.access_token}` },
      body: JSON.stringify({ confirm: "DELETE", password, captchaToken: captcha }),
    }).catch(() => null);
    setBusy(false);
    setCaptcha("");
    setCapReset((n) => n + 1); // a security-check token works only once

    if (!res) return setError("Network error. Check your internet connection and try again.");
    if (res.status === 404 || res.status === 405) {
      return setError("Account deletion is not available right now. Please contact support.");
    }
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      const text = json.error ?? "Could not delete the account.";
      setError(friendlyError(text));
      if (/sign in again/i.test(text)) setSignInAgain(true);
      if (res.status === 409) recheck();
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    window.location.replace("/goodbye?deleted=1");
  };

  if (!ready) return <Loader full />;

  if (loadError) {
    return (
      <main className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-md mx-auto space-y-5 text-gray-900">
          <PageHeader title="Delete account" subtitle="Remove your account and personal details" href="/profile" back="Profile" />
          <section className="bg-white rounded-2xl shadow p-5 space-y-3 text-center" style={{ borderLeft: "4px solid #dc2626" }}>
            <p className="flex items-center justify-center gap-2 font-bold text-red-700">
              <Icon name="alert" className="w-5 h-5" />
              Could not check your account
            </p>
            <p className="text-sm text-gray-800">{loadError}</p>
            <button onClick={recheck} className="w-full bg-white border-2 border-indigo-300 font-bold rounded-xl p-3 active:scale-[0.98]">
              Try again
            </button>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 pb-12">
      <div className="max-w-md mx-auto space-y-5 text-gray-900 stagger">
        <PageHeader title="Delete account" subtitle="Remove your account and personal details" href="/profile" back="Profile" />

        <section className="bg-white rounded-2xl shadow p-4 space-y-4">
          <div className="flex items-start gap-3">
            <Tile name="trash" color="#dc2626" />
            <div>
              <p className="font-bold">What gets erased</p>
              <ul className="mt-2 grid gap-1.5">
                {ERASED.map((t) => (
                  <li key={t} className="flex items-center gap-2 text-sm">
                    <span className="text-red-600">
                      <Icon name="close" className="w-3.5 h-3.5" size={14} />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-indigo-50 border border-indigo-100 p-3">
            <span className="text-indigo-600 mt-0.5">
              <Icon name="receipt" className="w-5 h-5" />
            </span>
            <div className="text-sm">
              <p className="font-bold">What is kept, without your name</p>
              <p className="text-gray-800 mt-0.5">
                Payment records for paid trips, because other people depend on them. For example, a driver being paid for a completed trip. Your name, phone, pickup and destination are removed from them.
              </p>
            </div>
          </div>
          <p className="text-xs text-gray-700">Unpaid and cancelled requests are removed completely. This cannot be undone.</p>
        </section>

        {blockers.length > 0 ? (
          <section className="bg-white rounded-2xl shadow p-4 space-y-3" style={{ borderLeft: "4px solid #dc2626" }}>
            <p className="flex items-center gap-2 font-bold text-red-700">
              <Icon name="alert" className="w-5 h-5" />
              You cannot delete your account yet
            </p>
            {blockers.map((b) => (
              <p key={b.code} className="text-sm bg-red-50 border border-red-200 text-red-800 rounded-xl p-3">
                {b.message}
              </p>
            ))}
            <p className="text-xs text-gray-700">Once these are cleared, come back here and the delete button will open.</p>
            <button onClick={recheck} className="w-full flex items-center justify-center gap-2 bg-white border-2 border-indigo-300 font-bold rounded-xl p-3 active:scale-[0.98]">
              <Icon name="undo" className="w-4 h-4" />
              Check again
            </button>
          </section>
        ) : (
          <section className="bg-white rounded-2xl shadow p-4 space-y-3">
            {!hasPassword && (
              <p className="flex items-start gap-2 rounded-xl bg-indigo-50 border border-indigo-100 text-sm p-3">
                <span className="text-indigo-600 mt-0.5 shrink-0">
                  <Icon name="info" className="w-4 h-4" />
                </span>
                You signed in with Google. For your safety, you must have signed in within the last 15 minutes to delete your account. If it has been longer, you will be asked to sign in again.
              </p>
            )}

            <p className="text-sm font-bold">Type DELETE to confirm</p>
            <input
              className="w-full border-2 border-red-200 rounded-xl p-3 uppercase tracking-widest"
              autoComplete="off"
              maxLength={10}
              placeholder="DELETE"
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                setError("");
              }}
            />

            {hasPassword && (
              <>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 w-12 flex items-center justify-center text-indigo-500 pointer-events-none">
                    <Icon name="lock" className="w-5 h-5" />
                  </span>
                  <input
                    className="w-full border-2 border-indigo-200 rounded-xl p-3 pl-12"
                    type="password"
                    autoComplete="current-password"
                    maxLength={200}
                    placeholder="Your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                  />
                </div>
                <Turnstile onToken={setCaptcha} resetKey={capReset} />
              </>
            )}

            {error && (
              <div className="slide-in space-y-2 rounded-xl bg-red-50 text-red-700 text-sm font-semibold p-3">
                <p className="flex items-start gap-2">
                  <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
                  {error}
                </p>
                {signInAgain && (
                  <button onClick={signInAgainNow} className="w-full bg-white border-2 border-red-200 text-red-700 font-bold rounded-lg p-2.5 active:scale-[0.98]">
                    Sign in again
                  </button>
                )}
              </div>
            )}

            <button
              onClick={remove}
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 bg-red-600 text-white font-bold rounded-xl p-4 disabled:opacity-60 active:scale-[0.98]"
            >
              {busy ? (
                <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              ) : (
                <Icon name="trash" className="w-5 h-5" />
              )}
              {busy ? "Deleting..." : "Delete my account permanently"}
            </button>
          </section>
        )}
      </div>
    </main>
  );
}