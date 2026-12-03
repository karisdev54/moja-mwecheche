"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Loader from "@/components/Loader";
import { Empty, Icon, PageHeader, Tile } from "@/components/AdminUI";
import { clearAll, markRead, useNotifications, type Notice } from "@/lib/notifications";
import { disablePush, enablePush, pushState, type PushState } from "@/lib/push";
import { alertDialog, confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";

const KIND: Record<string, { icon: string; color: string }> = {
  request: { icon: "car", color: "#6366f1" },
  accepted: { icon: "check", color: "#2563eb" },
  paid: { icon: "wallet", color: "#059669" },
  started: { icon: "trend", color: "#7c3aed" },
  complete: { icon: "check", color: "#059669" },
  cancelled: { icon: "close", color: "#6b7280" },
  expired: { icon: "clock", color: "#dc2626" },
  refund: { icon: "refund", color: "#f43f5e" },
  payout: { icon: "send", color: "#d97706" },
  approved: { icon: "verify", color: "#059669" },
  rejected: { icon: "alert", color: "#dc2626" },
  report: { icon: "flag", color: "#f97316" },
  test: { icon: "bell", color: "#4338ca" },
  arrived: { icon: "pin", color: "#059669" },
  noshow: { icon: "close", color: "#6b7280" },
  late: { icon: "clock", color: "#d97706" },
  hold: { icon: "alert", color: "#dc2626" },
};

function ago(iso: string, now: number) {
  if (!now) return "";
  const s = Math.max(1, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString([], { day: "numeric", month: "short" });
}

export default function NotificationsPage() {
  const router = useRouter();
  const { items, unread, ready } = useNotifications();
  const [ok, setOk] = useState(false);
  const [push, setPush] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.replace("/login");
      const { data: p } = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
      if (!active) return;
      if (p?.role === "admin") return router.replace("/admin/notifications");
      setOk(true);
      setPush(await pushState());
    })();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    const t0 = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => {
      clearTimeout(t0);
      clearInterval(t);
    };
  }, []);

  const turnOn = async () => {
    setBusy(true);
    const r = await enablePush();
    setBusy(false);
    setPush(await pushState());
    if (r.ok) toast("Alerts are on for this device", { tone: "ok" });
    else if (r.message) toast(r.message, { tone: "warn", ms: 5000 });
  };

  const turnOff = async () => {
    const yes = await confirmDialog({
      title: "Turn off alerts on this device?",
      message: "You will still see alerts inside the app, but you will not get them when the app is closed.",
      confirmText: "Turn off",
    });
    if (!yes) return;
    await disablePush();
    setPush(await pushState());
    toast("Alerts are off on this device", { tone: "warn" });
  };

  const test = async () => {
    const { error } = await supabase.rpc("send_test_notification");
    if (error) await alertDialog({ title: "Could not send the test", message: friendlyError(error.message) });
  };

  const open = (n: Notice) => {
    if (!n.read_at) void markRead([n.id]);
    if (n.href) router.push(n.href);
  };

  const wipe = async () => {
    const yes = await confirmDialog({ title: "Clear all alerts?", message: "This removes them from the list.", confirmText: "Clear all", danger: true });
    if (yes) await clearAll();
  };

  if (!ok || !ready) return <Loader full />;

  return (
    <main className="min-h-screen bg-gray-50 p-4 pb-28">
      <div className="max-w-md mx-auto space-y-5 text-gray-900">
        <PageHeader title="Alerts" subtitle={unread > 0 ? `${unread} unread` : "You are all caught up"} href="/dashboard" />

        <section className="bg-white rounded-2xl shadow p-4 space-y-3">
          <div className="flex items-start gap-3">
            <Tile name="bell" color="#4338ca" />
            <div className="flex-1 min-w-0">
              <p className="font-bold">Alerts on this device</p>
              <p className="text-xs text-gray-700">
                {push === "on"
                  ? "On. You will get alerts even when the app is closed."
                  : push === "denied"
                    ? "Blocked. Allow notifications for this site in your browser or phone settings, then come back."
                    : push === "unsupported"
                      ? "This browser cannot show alerts when the app is closed. On iPhone, add the app to your Home Screen and open it from there."
                      : push === "no-key"
                        ? "Phone alerts are not available right now. You still get alerts inside the app."
                        : "Get new jobs and booking updates even when the app is closed."}
              </p>
            </div>
          </div>

          {push === "off" && (
            <button onClick={turnOn} disabled={busy} className="btn-shine grad-bg w-full text-white font-bold rounded-xl p-3 disabled:opacity-60 active:scale-[0.98]">
              {busy ? "Turning on..." : "Turn on alerts"}
            </button>
          )}
          {push === "on" && (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={test} className="bg-white border-2 border-indigo-200 font-bold rounded-xl p-3 text-sm active:scale-95">
                Send a test
              </button>
              <button onClick={turnOff} className="bg-white border-2 border-red-200 text-red-700 font-bold rounded-xl p-3 text-sm active:scale-95">
                Turn off
              </button>
            </div>
          )}
        </section>

        {items.length > 0 && (
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => markRead()}
              disabled={unread === 0}
              className="text-sm font-bold text-indigo-700 disabled:opacity-40"
            >
              Mark all as read
            </button>
            <button onClick={wipe} className="text-sm font-bold text-red-600">
              Clear all
            </button>
          </div>
        )}

        {items.length === 0 ? (
          <Empty icon="bell" title="No alerts yet" text="Booking updates, payments and approvals will show up here." />
        ) : (
          items.map((n) => {
            const k = KIND[n.kind] ?? { icon: "bell", color: "#4338ca" };
            return (
              <button
                key={n.id}
                onClick={() => open(n)}
                className="w-full flex items-start gap-3 bg-white rounded-2xl shadow p-3 text-left active:scale-[0.98]"
                style={{ borderLeft: `4px solid ${n.read_at ? "transparent" : k.color}` }}
              >
                <Tile name={k.icon} color={k.color} />
                <span className="flex-1 min-w-0">
                  <span className={`block text-sm ${n.read_at ? "font-semibold" : "font-extrabold"}`}>{n.title}</span>
                  {n.body && <span className="block text-sm text-gray-800">{n.body}</span>}
                  <span className="block text-xs text-gray-700 mt-1">{ago(n.created_at, now)}</span>
                </span>
                {!n.read_at && <span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ background: k.color }} />}
              </button>
            );
          })
        )}
      </div>
    </main>
  );
}