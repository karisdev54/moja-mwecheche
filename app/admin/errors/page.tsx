"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Loader from "@/components/Loader";
import { Empty, Icon, PageHeader, Pill, Stat } from "@/components/AdminUI";
import { alertDialog, confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";

type E = {
  id: string;
  source: string;
  message: string;
  stack: string | null;
  path: string | null;
  count: number;
  created_at: string;
  last_seen: string;
  resolved: boolean;
  user_name: string | null;
};
type Res = { key: string; rows: E[]; error: string };

const SRC: Record<string, { label: string; color: string }> = {
  browser: { label: "Phone or browser", color: "#6366f1" },
  server: { label: "Server", color: "#dc2626" },
  api: { label: "API", color: "#d97706" },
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

export default function ErrorsPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [tick, setTick] = useState(0);
  const [res, setRes] = useState<Res | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return active && setAllowed(false);
      const { data: p } = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
      if (active) setAllowed(p?.role === "admin");
    })();
    return () => {
      active = false;
    };
  }, []);

  const key = `${tab}|${tick}`;

  useEffect(() => {
    if (allowed !== true) return;
    let active = true;
    supabase.rpc("admin_errors", { p_resolved: tab === "resolved", p_limit: 60 }).then(({ data, error }) => {
      if (!active) return;
      setNow(Date.now());
      setRes({ key, rows: (data ?? []) as E[], error: error ? friendlyError(error.message) : "" });
    });
    return () => {
      active = false;
    };
  }, [allowed, key, tab]);

  const resolve = async (id: string | null) => {
    if (id === null) {
      const ok = await confirmDialog({ title: "Mark everything as fixed?", message: "Every open problem moves to Fixed. New ones will still appear.", confirmText: "Mark all fixed" });
      if (!ok) return;
    }
    const { error } = await supabase.rpc("admin_resolve_errors", { p_id: id });
    if (error) {
      await alertDialog({ title: "Could not update", message: friendlyError(error.message) });
      return;
    }
    toast(id === null ? "All marked as fixed" : "Marked as fixed", { tone: "ok" });
    setTick((t) => t + 1);
  };

  if (allowed === false) {
    return (
      <p className="p-6">
        Not authorized. <Link href="/login" className="underline">Log in as admin</Link>
      </p>
    );
  }

  const loading = allowed === null || !res || res.key !== key;
  const rows = res && res.key === key ? res.rows : [];
  const total = rows.reduce((s, r) => s + r.count, 0);

  return (
    <main className="min-h-screen bg-gray-50 p-4 pb-12">
      <div className="max-w-2xl mx-auto space-y-5 text-gray-900">
        <PageHeader title="Errors" subtitle="Problems the app ran into" />

        <div className="grid grid-cols-2 gap-3">
          <Stat icon="alert" color="#dc2626" label={tab === "open" ? "Open problems" : "Fixed problems"} value={rows.length} loading={loading} />
          <Stat icon="chart" color="#d97706" label="Times they happened" value={total} loading={loading} />
        </div>

        <div className="flex items-center gap-2">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-indigo-100 p-1 flex-1">
            {(["open", "resolved"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-xl py-2.5 text-sm font-bold transition-all active:scale-95 ${tab === t ? "bg-white text-indigo-800 shadow" : "text-gray-700"}`}
              >
                {t === "open" ? "Open" : "Fixed"}
              </button>
            ))}
          </div>
          {tab === "open" && rows.length > 0 && (
            <button onClick={() => void resolve(null)} className="shrink-0 bg-white border-2 border-indigo-200 font-bold rounded-xl px-3 py-2.5 text-sm active:scale-95">
              Mark all fixed
            </button>
          )}
        </div>

        {!loading && res?.error && <p className="text-sm font-semibold text-red-600">{res.error}</p>}
        {loading && <Loader label="Loading" />}

        {!loading && !res?.error && rows.length === 0 && (
          <Empty
            icon="check"
            title={tab === "open" ? "No problems" : "Nothing fixed yet"}
            text={tab === "open" ? "Nothing has gone wrong that we know of." : "Problems you mark as fixed appear here."}
          />
        )}

        {!loading &&
          rows.map((r) => {
            const s = SRC[r.source] ?? { label: r.source, color: "#6b7280" };
            const isOpen = openId === r.id;
            return (
              <article key={r.id} className="bg-white rounded-2xl shadow overflow-hidden flex">
                <div className="w-1.5 shrink-0" style={{ background: s.color }} />
                <div className="flex-1 min-w-0 p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold text-sm break-words min-w-0">{r.message}</p>
                    <Pill text={`${r.count} time${r.count === 1 ? "" : "s"}`} color={r.count > 5 ? "#dc2626" : "#d97706"} />
                  </div>
                  <p className="text-xs text-gray-700 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Pill text={s.label} color={s.color} />
                    {r.path && <span className="font-mono">{r.path}</span>}
                    <span>Last seen {ago(r.last_seen, now)}</span>
                    {r.user_name && <span>Person: {r.user_name}</span>}
                  </p>

                  {r.stack && (
                    <>
                      <button onClick={() => setOpenId(isOpen ? null : r.id)} className="text-xs font-bold text-indigo-700">
                        {isOpen ? "Hide details" : "Show details"}
                      </button>
                      {isOpen && (
                        <pre className="rounded-xl bg-indigo-50 p-3 text-[11px] overflow-x-auto font-mono whitespace-pre-wrap">{r.stack}</pre>
                      )}
                    </>
                  )}

                  {!r.resolved && (
                    <button
                      onClick={() => void resolve(r.id)}
                      className="w-full flex items-center justify-center gap-2 bg-green-600 text-white font-bold rounded-xl p-2.5 text-sm active:scale-95"
                    >
                      <Icon name="check" className="w-4 h-4" />
                      Mark as fixed
                    </button>
                  )}
                </div>
              </article>
            );
          })}
      </div>
    </main>
  );
}