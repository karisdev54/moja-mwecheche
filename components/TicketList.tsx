"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Avatar from "@/components/Avatar";
import { Empty, Icon, Pill, Tile } from "@/components/AdminUI";
import { friendlyError } from "@/lib/net";
import { ago, iconOf, ticketState, type TicketRow } from "@/lib/support";

const FILTERS = [
    { v: "needs_reply", label: "Needs reply" },
    { v: "waiting", label: "Waiting for user" },
    { v: "resolved", label: "Resolved" },
    { v: "all", label: "All" },
];

export default function TicketList({ admin }: { admin: boolean }) {
    const [filter, setFilter] = useState("needs_reply");
    const [rows, setRows] = useState<TicketRow[] | null>(null);
    const [counts, setCounts] = useState<{ needs_reply: number; waiting: number } | null>(null);
    const [err, setErr] = useState("");
    const [now, setNow] = useState(0);
    const [tries, setTries] = useState(0);

    useEffect(() => {
        let active = true;
        const run = async () => {
            const [list, c] = await Promise.all([
                admin ? supabase.rpc("admin_tickets", { p_filter: filter }) : supabase.rpc("my_tickets"),
                admin ? supabase.rpc("admin_ticket_counts") : Promise.resolve({ data: null, error: null }),
            ]);
            if (!active) return;
            setNow(Date.now());
            if (list.error) return setErr(friendlyError(list.error.message));
            setErr("");
            setRows((list.data ?? []) as TicketRow[]);
            if (c.data) setCounts(c.data as { needs_reply: number; waiting: number });
        };
        void run();
        const t = setInterval(() => {
            if (document.visibilityState === "visible") void run();
        }, 20000);
        return () => {
            active = false;
            clearInterval(t);
        };
    }, [admin, filter, tries]);

    return (
        <div className="space-y-3">
            {admin && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                    {FILTERS.map((f) => {
                        const n = f.v === "needs_reply" ? counts?.needs_reply : f.v === "waiting" ? counts?.waiting : undefined;
                        return (
                            <button
                                key={f.v}
                                onClick={() => {
                                    setRows(null);
                                    setFilter(f.v);
                                }}
                                className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-semibold border-2 ${filter === f.v ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-indigo-200"
                                    }`}
                            >
                                {f.label}
                                {n ? <span className="min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center">{n}</span> : null}
                            </button>
                        );
                    })}
                </div>
            )}

            {err && (
                <div className="bg-white rounded-2xl shadow p-4 space-y-2" style={{ borderLeft: "4px solid #dc2626" }}>
                    <p className="text-sm font-semibold text-red-700">{err}</p>
                    <button onClick={() => setTries((t) => t + 1)} className="text-sm font-bold underline">
                        Try again
                    </button>
                </div>
            )}

            {!rows && !err && <div className="h-24 rounded-2xl bg-indigo-100/60 animate-pulse" />}

            {rows && rows.length === 0 && (
                <Empty
                    icon="inbox"
                    title={admin ? "Nothing here" : "No requests yet"}
                    text={admin ? "New requests from users will appear here." : "When you ask for help or report a problem, you can follow it here."}
                />
            )}

            {rows?.map((r) => {
                const st = ticketState(r, admin);
                const unread = !admin && r.user_unread;
                return (
                    <Link
                        key={r.id}
                        href={admin ? `/admin/support/${r.id}` : `/support/${r.id}`}
                        className="flex items-start gap-3 bg-white rounded-2xl shadow p-3 active:scale-[0.98]"
                        style={{ borderLeft: `4px solid ${r.category === "safety" ? "#dc2626" : unread ? "#4338ca" : "transparent"}` }}
                    >
                        {admin ? <Avatar src={r.avatar_url ?? null} name={r.user_name ?? "User"} size={40} /> : <Tile name={iconOf(r.category)} color="#6366f1" />}
                        <div className="flex-1 min-w-0 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                                <p className={`text-sm truncate ${unread ? "font-extrabold" : "font-bold"}`}>
                                    {admin ? `${r.user_name || "User"} (${r.user_role})` : r.subject}
                                </p>
                                <Pill text={st.text} color={st.color} />
                            </div>
                            {admin && <p className="text-xs font-semibold text-indigo-700">{r.subject}</p>}
                            <p className="text-xs text-gray-700 truncate">{r.preview}</p>
                            <p className="text-[11px] text-gray-700">
                                #{r.ref} · {ago(r.last_activity_at, now)}
                            </p>
                        </div>
                        {unread && <span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 bg-indigo-600" />}
                        <Icon name="chevron" className="w-4 h-4 text-gray-700 mt-1.5" />
                    </Link>
                );
            })}
        </div>
    );
}