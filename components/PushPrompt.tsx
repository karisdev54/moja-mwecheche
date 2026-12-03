"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/AdminUI";
import { enablePush, pushState } from "@/lib/push";
import { toast } from "@/lib/toast";

const KEY = "push-prompt-dismissed";
const WEEK = 7 * 24 * 3600 * 1000;

export default function PushPrompt({ role }: { role: "customer" | "driver" }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    pushState().then((s) => {
      if (!active || s !== "off") return;
      let at = 0;
      try {
        at = Number(localStorage.getItem(KEY) ?? 0);
      } catch {
        // storage blocked: just show it
      }
      if (Date.now() - at > WEEK) setShow(true);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!show) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {
      // storage blocked
    }
    setShow(false);
  };

  const turnOn = async () => {
    setBusy(true);
    const r = await enablePush();
    setBusy(false);
    if (r.ok) {
      toast("Alerts are on", { tone: "ok" });
      setShow(false);
    } else if (r.message) {
      toast(r.message, { tone: "warn", ms: 5000 });
      if (/blocked/i.test(r.message)) dismiss();
    }
  };

  return (
    <div className="slide-in flex items-center gap-3 rounded-2xl bg-white shadow-lg p-3 text-gray-900">
      <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "color-mix(in srgb, #4338ca 14%, var(--surface))", color: "#4338ca" }}>
        <Icon name="bell" className="w-5 h-5" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold leading-tight">Turn on alerts</p>
        <p className="text-xs text-gray-700">
          {role === "driver" ? "Hear about new jobs even when the app is closed." : "Know the moment a driver accepts, even when the app is closed."}
        </p>
      </div>
      <button onClick={turnOn} disabled={busy} className="btn-shine grad-bg text-white text-xs font-bold rounded-xl px-3 py-2.5 disabled:opacity-60 active:scale-95">
        {busy ? "..." : "Turn on"}
      </button>
      <button onClick={dismiss} aria-label="Not now" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-700 active:scale-90">
        <Icon name="close" className="w-4 h-4" />
      </button>
    </div>
  );
}