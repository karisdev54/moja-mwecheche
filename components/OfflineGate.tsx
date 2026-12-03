"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/AdminUI";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

async function reachable(): Promise<boolean> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(`/icon-192.png?ping=${Date.now()}`, { method: "HEAD", cache: "no-store", signal: ctl.signal });
    return r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const TIPS = [
  { icon: "device", text: "Check that Wi-Fi or mobile data is on" },
  { icon: "alert", text: "Turn airplane mode off" },
  { icon: "locate", text: "Move to a place with better signal" },
];

function Spin({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`w-4 h-4 rounded-full border-2 animate-spin ${
        dark ? "border-indigo-200 border-t-indigo-700" : "border-white/40 border-t-white"
      }`}
    />
  );
}

export default function OfflineGate() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const [unreachable, setUnreachable] = useState(false);
  const [checking, setChecking] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [restored, setRestored] = useState(false);
  const [stillDown, setStillDown] = useState(false);
  const fails = useRef(0);
  const probing = useRef(false);

  const down = !online || unreachable;
  const busy = checking || reloading || restored;

  useEffect(() => {
    let active = true;

    const run = async () => {
      if (probing.current) return;
      probing.current = true;
      const ok = await reachable();
      probing.current = false;
      if (!active) return;
      if (ok) {
        fails.current = 0;
        setUnreachable(false);
      } else {
        fails.current += 1;
        if (fails.current >= 2) setUnreachable(true);
      }
    };

    // A request failed somewhere in the app: confirm straight away, no waiting
    const onDown = async () => {
      if (probing.current) return;
      probing.current = true;
      const ok = await reachable();
      probing.current = false;
      if (!active) return;
      if (!ok) {
        fails.current = 2;
        setUnreachable(true);
      }
    };

    const wake = () => {
      if (document.visibilityState === "visible") run();
    };

    run();
    const t = setInterval(run, down ? 4000 : 15000);
    window.addEventListener("net:down", onDown);
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", wake);
    return () => {
      active = false;
      clearInterval(t);
      window.removeEventListener("net:down", onDown);
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [down]);

  const tryAgain = async () => {
    if (busy) return;
    setChecking(true);
    setStillDown(false);
    // The check always lasts about a second, so the person can see that something happened
    const [ok] = await Promise.all([reachable(), wait(1200)]);
    setChecking(false);
    if (ok) {
      fails.current = 0;
      setRestored(true);
      await wait(800);
      setUnreachable(false);
      setRestored(false);
    } else {
      setStillDown(true);
    }
  };

  const reload = async () => {
    if (busy) return;
    setReloading(true);
    await wait(600);
    window.location.reload();
  };

  if (!down) return null;

  const color = restored ? "#16a34a" : "#dc2626";

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={restored ? "Back online" : "Network error"}
      aria-busy={busy}
      className="fixed inset-0 z-[200] flex items-center justify-center p-5 overflow-y-auto"
      style={{ background: "linear-gradient(160deg, var(--bg), var(--surface))" }}
    >
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden text-gray-900 pop-in">
        <div
          className="h-1.5 transition-colors"
          style={{ background: restored ? "linear-gradient(90deg,#16a34a,#0e7490)" : "linear-gradient(90deg,#dc2626,#f97316)" }}
        />
        <div className="p-6 text-center space-y-4">
          <div className="relative mx-auto w-20 h-20">
            {!restored && <span className="pulse-ring absolute inset-0 rounded-full" style={{ background: "rgba(220,38,38,0.25)" }} />}
            <span
              className="relative w-20 h-20 rounded-full flex items-center justify-center transition-colors duration-300"
              style={{ background: `color-mix(in srgb, ${color} 14%, var(--surface))`, color }}
            >
              <Icon name={restored ? "tick" : "device"} className="w-9 h-9" size={36} />
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{restored ? "Back online" : "Network error"}</h1>
            <p className="text-sm text-gray-700 mt-1">
              {restored
                ? "Your connection is working again."
                : online
                  ? "Your phone is connected, but we cannot reach our servers. Your signal may be weak, or our service may be down for a moment."
                  : "You are offline. Your phone has no internet connection right now."}
            </p>
          </div>

          {!restored && (
            <ul className="text-left rounded-2xl bg-indigo-50 border border-indigo-100 p-3 space-y-2">
              {TIPS.map((t) => (
                <li key={t.text} className="flex items-center gap-2.5 text-sm">
                  <span className="text-indigo-600">
                    <Icon name={t.icon} className="w-4 h-4" />
                  </span>
                  {t.text}
                </li>
              ))}
            </ul>
          )}

          {stillDown && !busy && (
            <p className="slide-in text-sm font-semibold text-red-600">Still no connection. Please try again.</p>
          )}

          {!restored && (
            <div className="space-y-2">
              <button
                onClick={tryAgain}
                disabled={busy}
                className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-3.5 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {checking && <Spin />}
                {checking ? "Checking..." : "Try again"}
              </button>
              <button
                onClick={reload}
                disabled={busy}
                className="w-full bg-white border-2 border-indigo-200 font-bold rounded-2xl p-3 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {reloading && <Spin dark />}
                {reloading ? "Reloading..." : "Reload the page"}
              </button>
            </div>
          )}

          {!restored && (
            <p className="text-xs text-gray-700 flex items-center justify-center gap-2">
              <span className="w-3 h-3 rounded-full border-2 border-indigo-200 border-t-indigo-700 animate-spin" />
              Reconnecting automatically. What you were typing is kept.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}