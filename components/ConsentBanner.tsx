"use client";
import { useState } from "react";
import Link from "next/link";
import { HAS_OPTIONAL, closeConsent, saveConsent, useConsent, type Consent } from "@/lib/consent";

function Switch({ on, onChange, label, sub, locked = false }: { on: boolean; onChange?: (v: boolean) => void; label: string; sub: string; locked?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={locked} onClick={() => onChange?.(!on)} className="w-full flex items-center gap-3 text-left disabled:opacity-70">
      <span className="flex-1">
        <span className="block text-sm font-bold">{label}</span>
        <span className="block text-xs text-gray-700">{sub}</span>
      </span>
      <span className="relative w-11 h-6 rounded-full shrink-0 transition-colors" style={{ background: on ? "#4338ca" : "#9ca3af" }}>
        <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform" style={{ transform: on ? "translateX(20px)" : "translateX(0)" }} />
      </span>
    </button>
  );
}

function Panel({ current, canClose }: { current: Consent | null; canClose: boolean }) {
  const [more, setMore] = useState(false);
  const [analytics, setAnalytics] = useState(current?.analytics ?? false);
  const [marketing, setMarketing] = useState(current?.marketing ?? false);

  return (
    <div role="dialog" aria-label="Cookie choices" className="fixed z-[120] left-3 right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] mx-auto max-w-lg rounded-3xl bg-white shadow-2xl border border-indigo-100 p-4 space-y-3 text-gray-900 pop-in">
      <div>
        <p className="font-extrabold">Your cookie choices</p>
        <p className="text-sm text-gray-700 mt-1">
          We use cookies that are needed to make KEY AND GO work. With your permission we would also use cookies to measure how the site is used and to show our ads.
          You decide. Read more in our <Link href="/privacy#cookies" className="underline font-semibold">Privacy Policy</Link>.
        </p>
      </div>

      {more && (
        <div className="space-y-3 rounded-2xl bg-indigo-50 p-3">
          <Switch on label="Needed to work" sub="Keeps you signed in and remembers your choices. Always on." locked />
          <Switch on={analytics} onChange={setAnalytics} label="Measuring use" sub="Helps us see which pages are used and fix problems." />
          <Switch on={marketing} onChange={setMarketing} label="Advertising" sub="Lets us see whether our ads led to a booking." />
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => saveConsent(false, false)} className="rounded-xl border-2 border-indigo-300 bg-white p-3 font-bold active:scale-95">
          Reject all
        </button>
        <button onClick={() => saveConsent(true, true)} className="rounded-xl border-2 border-indigo-300 bg-white p-3 font-bold active:scale-95">
          Accept all
        </button>
      </div>

      {more ? (
        <button onClick={() => saveConsent(analytics, marketing)} className="btn-shine grad-bg w-full text-white font-bold rounded-xl p-3 active:scale-95">
          Save my choices
        </button>
      ) : (
        <button onClick={() => setMore(true)} className="w-full text-sm font-bold text-indigo-700">
          Choose what to allow
        </button>
      )}

      {canClose && (
        <button onClick={closeConsent} className="w-full text-sm font-bold text-gray-700">
          Close
        </button>
      )}
    </div>
  );
}

export default function ConsentBanner() {
  const s = useConsent();
  if (!HAS_OPTIONAL || !s.ready) return null;
  const show = !s.consent || s.panel;
  if (!show) return null;
  return <Panel key={s.panel ? "reopened" : "first"} current={s.consent} canClose={!!s.consent} />;
}