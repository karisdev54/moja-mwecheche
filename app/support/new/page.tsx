"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Loader from "@/components/Loader";
import { Icon, PageHeader, Tile } from "@/components/AdminUI";
import { friendlyError } from "@/lib/net";
import { CATEGORIES, RESPONSE_HOURS } from "@/lib/support";

type Trip = { id: string; task_type: string; scheduled_at: string; status: string };
const UUID = /^[0-9a-f-]{36}$/i;

function Form() {
    const router = useRouter();
    const params = useSearchParams();
    const pre = params.get("booking") ?? "";
    const [ready, setReady] = useState(false);
    const [cat, setCat] = useState("");
    const [trip, setTrip] = useState(UUID.test(pre) ? pre : "");
    const [trips, setTrips] = useState<Trip[]>([]);
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState("");

    useEffect(() => {
        let active = true;
        (async () => {
            const { data: s } = await supabase.auth.getSession();
            const uid = s.session?.user.id;
            if (!uid) return router.replace("/login");
            const { data } = await supabase
                .from("bookings")
                .select("id,task_type,scheduled_at,status")
                .or(`customer_id.eq.${uid},driver_id.eq.${uid}`)
                .order("created_at", { ascending: false })
                .limit(10);
            if (!active) return;
            setTrips((data ?? []) as Trip[]);
            setReady(true);
        })();
        return () => {
            active = false;
        };
    }, [router]);

    const submit = async () => {
        if (busy) return;
        setMsg("");
        if (!cat) return setMsg("Choose what this is about.");
        if (text.trim().length < 10) return setMsg("Please describe it in at least 10 characters.");
        setBusy(true);
        const { data, error } = await supabase.rpc("create_ticket", { p_category: cat, p_booking: trip || null, p_message: text.trim() });
        setBusy(false);
        if (error) return setMsg(friendlyError(error.message));
        router.replace(`/support/${data as string}?new=1`);
    };

    if (!ready) return <Loader full />;

    return (
        <main className="min-h-screen bg-gray-50 p-4 pb-12">
            <div className="max-w-md mx-auto space-y-5 text-gray-900">
                <PageHeader title="New request" subtitle={`We usually reply within ${RESPONSE_HOURS} hours`} href="/support" />

                <section className="bg-white rounded-2xl shadow p-4 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-700">What is it about?</p>
                    <div className="grid gap-2">
                        {CATEGORIES.map((c) => (
                            <button
                                key={c.v}
                                type="button"
                                onClick={() => {
                                    setCat(c.v);
                                    setMsg("");
                                }}
                                className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left active:scale-[0.98] ${cat === c.v ? "border-indigo-600 bg-indigo-50" : "border-indigo-100 bg-white"
                                    }`}
                            >
                                <Tile name={c.icon} color={c.v === "safety" ? "#dc2626" : "#6366f1"} size="w-10 h-10" />
                                <span className="flex-1">
                                    <span className="block text-sm font-bold">{c.label}</span>
                                    <span className="block text-xs text-gray-700">{c.hint}</span>
                                </span>
                                {cat === c.v && (
                                    <span className="text-indigo-700">
                                        <Icon name="tick" className="w-5 h-5" />
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </section>

                {cat === "safety" && (
                    <p className="flex items-start gap-2 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold p-3">
                        <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
                        If you are in danger right now, call 999 or 112 first. Then tell us what happened, and we will act on it as a priority.
                    </p>
                )}

                {trips.length > 0 && (
                    <section className="bg-white rounded-2xl shadow p-4 space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-gray-700">Which trip? (optional)</p>
                        <select className="w-full border-2 border-indigo-200 rounded-xl p-3 bg-white text-sm" value={trip} onChange={(e) => setTrip(e.target.value)}>
                            <option value="">No specific trip</option>
                            {trips.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.task_type}, {new Date(t.scheduled_at).toLocaleDateString([], { day: "numeric", month: "short" })}, {t.status}
                                </option>
                            ))}
                        </select>
                    </section>
                )}

                <section className="bg-white rounded-2xl shadow p-4 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-700">Tell us what happened</p>
                    <textarea
                        className="w-full border-2 border-indigo-200 rounded-xl p-3 bg-white text-sm"
                        rows={6}
                        maxLength={1000}
                        placeholder="Give us the details, so we can help quickly. For a payment, include the M-Pesa code."
                        value={text}
                        onChange={(e) => {
                            setText(e.target.value);
                            setMsg("");
                        }}
                    />
                    <p className="text-[11px] text-gray-700 text-right">{text.length}/1000</p>
                </section>

                {msg && (
                    <p className="slide-in flex items-start gap-2 rounded-xl bg-red-50 text-red-700 text-sm font-semibold p-3">
                        <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
                        {msg}
                    </p>
                )}

                <button
                    onClick={submit}
                    disabled={busy}
                    className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-4 shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                    {busy ? <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <Icon name="send" className="w-5 h-5" />}
                    {busy ? "Sending..." : "Send request"}
                </button>
            </div>
        </main>
    );
}

export default function NewRequestPage() {
    return (
        <Suspense fallback={<Loader full />}>
            <Form />
        </Suspense>
    );
}