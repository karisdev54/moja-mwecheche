"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Avatar from "@/components/Avatar";
import Loader from "@/components/Loader";
import { Icon, Pill } from "@/components/AdminUI";
import { alertDialog, confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";
import { RESPONSE_HOURS, ticketState } from "@/lib/support";

type Msg = { from_admin: boolean; body: string; at: string };
type Thread = {
    ticket: { id: string; ref: string; category: string; subject: string; status: string; waiting_on: string; opened_at: string };
    messages: Msg[];
    booking: { id: string; task: string; when: string; price: number; status: string; paid: boolean } | null;
    user?: { name: string | null; phone: string | null; role: string; avatar_url: string | null } | null;
};

const CANNED = [
    "Thank you for telling us. We are looking into this and will update you here.",
    "Your refund has been sent to your M-Pesa. Please check your messages and tell us if it does not arrive.",
    "We checked this trip and found no problem on our side. If you have more details, please reply here.",
    "Please send a clear photo of the document in Profile, and we will check it again.",
    "We are sorry about this. We have spoken to the person involved and taken action.",
];

const stamp = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export default function TicketThread({ id, admin, isNew = false }: { id: string; admin: boolean; isNew?: boolean }) {
    const router = useRouter();
    const [data, setData] = useState<Thread | null>(null);
    const [err, setErr] = useState("");
    const [text, setText] = useState("");
    const [busy, setBusy] = useState<"send" | "resolve" | "reopen" | null>(null);
    const [tick, setTick] = useState(0);
    const end = useRef<HTMLDivElement>(null);

    const load = useCallback(async () => {
        const { data: d, error } = await supabase.rpc("ticket_thread", { p_report: id });
        if (error) {
            if (/not logged in/i.test(error.message)) return router.replace("/login");
            return setErr(/not found/i.test(error.message) ? "We could not find this request." : friendlyError(error.message));
        }
        setErr("");
        setData(d as Thread);
    }, [id, router]);

    useEffect(() => {
        let active = true;
        const go = () => {
            if (active) void load();
        };
        go();
        const t = setInterval(() => {
            if (document.visibilityState === "visible") go();
        }, 15000);
        window.addEventListener("focus", go);
        return () => {
            active = false;
            clearInterval(t);
            window.removeEventListener("focus", go);
        };
    }, [load, tick]);

    const count = data?.messages.length ?? 0;
    useEffect(() => {
        end.current?.scrollIntoView({ block: "end" });
    }, [count]);

    const send = async (resolve: boolean) => {
        if (busy) return;
        const body = text.trim();
        if (body.length < 2) return void alertDialog({ title: "Write a message first", message: "Type your message, then send it." });
        if (resolve) {
            const ok = await confirmDialog({
                title: "Send and resolve?",
                message: "The person gets this message and the request is marked as resolved. They can still reply to reopen it for 14 days.",
                confirmText: "Send and resolve",
            });
            if (!ok) return;
        }
        setBusy(resolve ? "resolve" : "send");
        const { error } = admin
            ? await supabase.rpc("admin_ticket_reply", { p_report: id, p_body: body, p_resolve: resolve })
            : await supabase.rpc("ticket_reply", { p_report: id, p_body: body });
        setBusy(null);
        if (error) return void alertDialog({ title: "Could not send", message: friendlyError(error.message) });
        setText("");
        toast(admin ? (resolve ? "Sent and resolved" : "Reply sent") : "Message sent", { tone: "ok" });
        setTick((n) => n + 1);
    };

    const reopen = async () => {
        setBusy("reopen");
        const { error } = await supabase.rpc("admin_ticket_reopen", { p_report: id });
        setBusy(null);
        if (error) return void alertDialog({ title: "Could not reopen", message: friendlyError(error.message) });
        setTick((n) => n + 1);
    };

    if (err && !data) {
        return (
            <div className="bg-white rounded-2xl shadow p-5 text-center space-y-3" style={{ borderLeft: "4px solid #dc2626" }}>
                <p className="text-sm font-semibold text-red-700">{err}</p>
                <button onClick={() => setTick((n) => n + 1)} className="font-bold underline text-sm">
                    Try again
                </button>
            </div>
        );
    }
    if (!data) return <Loader label="Loading" />;

    const { ticket: t, messages, booking, user } = data;
    const st = ticketState(t, admin);
    const resolved = t.status === "resolved";

    return (
        <div className="space-y-4">
            {isNew && !admin && (
                <div className="slide-in flex items-start gap-3 rounded-2xl bg-green-50 text-green-900 p-4">
                    <span className="mt-0.5">
                        <Icon name="check" className="w-5 h-5" />
                    </span>
                    <div className="text-sm">
                        <p className="font-bold">We have your request</p>
                        <p>
                            Your reference is <b>#{t.ref}</b>. We usually reply within {RESPONSE_HOURS} hours. You will get an alert in the app when we do.
                        </p>
                    </div>
                </div>
            )}

            <section className="bg-white rounded-2xl shadow p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="font-extrabold leading-tight">{t.subject}</h2>
                        <p className="text-xs text-gray-700">
                            #{t.ref} · opened {stamp(t.opened_at)}
                        </p>
                    </div>
                    <Pill text={st.text} color={st.color} />
                </div>

                {admin && user && (
                    <div className="flex items-center gap-3 rounded-xl bg-indigo-50 p-3">
                        <Avatar src={user.avatar_url} name={user.name} size={40} />
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold truncate">{user.name || "User"}</p>
                            <p className="text-xs text-gray-700 capitalize">{user.role}</p>
                        </div>
                        {user.phone && (
                            <a href={`tel:${user.phone}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-700">
                                <Icon name="phone" className="w-4 h-4" />
                                {user.phone}
                            </a>
                        )}
                    </div>
                )}

                {booking && (
                    <p className="flex items-center gap-2 text-xs rounded-xl bg-indigo-50 p-3 text-gray-800">
                        <Icon name="car" className="w-4 h-4 text-indigo-700" />
                        About this trip: {booking.task}, {stamp(booking.when)}, KES {Math.round(Number(booking.price)).toLocaleString()}, {booking.status}
                        {booking.paid ? ", paid" : ""}
                    </p>
                )}
            </section>

            <div className="space-y-3">
                {messages.map((m, i) => {
                    const mine = admin ? m.from_admin : !m.from_admin;
                    return (
                        <div key={i} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                            <div
                                className="max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm"
                                style={{
                                    background: mine ? "#4338ca" : "var(--surface)",
                                    color: mine ? "#ffffff" : "inherit",
                                    borderBottomRightRadius: mine ? 6 : undefined,
                                    borderBottomLeftRadius: mine ? undefined : 6,
                                }}
                            >
                                <p className="text-[11px] font-bold opacity-80 mb-0.5">{m.from_admin ? "KEY AND GO support" : admin ? user?.name || "User" : "You"}</p>
                                <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>
                                <p className="text-[10px] opacity-70 mt-1">{stamp(m.at)}</p>
                            </div>
                        </div>
                    );
                })}
                <div ref={end} />
            </div>

            <section className="bg-white rounded-2xl shadow p-4 space-y-3">
                {admin && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {CANNED.map((c, i) => (
                            <button
                                key={i}
                                onClick={() => setText((cur) => (cur ? `${cur}\n${c}` : c))}
                                className="shrink-0 max-w-[14rem] truncate rounded-full border-2 border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold active:scale-95"
                                title={c}
                            >
                                {c}
                            </button>
                        ))}
                    </div>
                )}

                {!admin && resolved && <p className="text-xs text-gray-700">This request is resolved. If it is not fixed, write below to reopen it.</p>}

                <textarea
                    className="w-full border-2 border-indigo-200 rounded-xl p-3 bg-white text-sm"
                    rows={admin ? 4 : 3}
                    maxLength={1000}
                    placeholder={admin ? "Write a reply" : resolved ? "Write here to reopen this request" : "Add more details, or answer our question"}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                />
                <p className="text-[11px] text-gray-700 text-right">{text.length}/1000</p>

                <div className={admin ? "grid grid-cols-2 gap-2" : ""}>
                    <button
                        onClick={() => send(false)}
                        disabled={busy !== null || text.trim().length < 2}
                        className="btn-shine grad-bg w-full text-white font-bold rounded-xl p-3 shadow disabled:opacity-60 active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                        {busy === "send" && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                        {busy === "send" ? "Sending..." : admin ? "Send reply" : resolved ? "Reopen and send" : "Send"}
                    </button>
                    {admin && (
                        <button
                            onClick={() => send(true)}
                            disabled={busy !== null || text.trim().length < 2}
                            className="w-full bg-green-600 text-white font-bold rounded-xl p-3 disabled:opacity-60 active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                            {busy === "resolve" && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                            Send and resolve
                        </button>
                    )}
                </div>

                {admin && resolved && (
                    <button onClick={reopen} disabled={busy !== null} className="text-sm font-bold underline text-indigo-700">
                        Reopen without a message
                    </button>
                )}
            </section>
        </div>
    );
}