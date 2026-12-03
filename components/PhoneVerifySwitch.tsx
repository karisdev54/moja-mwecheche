"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Icon, Pill, Tile } from "@/components/AdminUI";
import { alertDialog, confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";

type State = { required: boolean; unverified: number; verified: number };

async function load(): Promise<State | null> {
    const [r, s] = await Promise.all([supabase.rpc("phone_verification_required"), supabase.rpc("admin_phone_stats")]);
    if (r.error || typeof r.data !== "boolean") return null;
    const st = (s.data ?? {}) as { unverified?: number; verified?: number };
    return { required: r.data, unverified: Number(st.unverified ?? 0), verified: Number(st.verified ?? 0) };
}

// A reminder for the admin dashboard, shown only while verification is OFF
export function PhoneVerifyReminder() {
    const [off, setOff] = useState(false);
    useEffect(() => {
        let active = true;
        supabase.rpc("phone_verification_required").then(({ data }) => {
            if (active) setOff(data === false);
        });
        return () => {
            active = false;
        };
    }, []);
    if (!off) return null;
    return (
        <Link
            href="/admin/security"
            className="group flex items-center gap-3 bg-white rounded-2xl shadow p-3 active:scale-[0.98]"
            style={{ borderLeft: "4px solid #d97706" }}
        >
            <Tile name="phone" color="#d97706" />
            <p className="flex-1 text-sm font-semibold">Phone verification is OFF. Turn it back on before launch.</p>
            <Icon name="chevron" className="w-5 h-5 text-gray-700 transition-transform group-hover:translate-x-1" />
        </Link>
    );
}

export default function PhoneVerifySwitch() {
    const [st, setSt] = useState<State | null>(null);
    const [failed, setFailed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        let active = true;
        load().then((s) => {
            if (!active) return;
            setSt(s);
            setFailed(s === null);
        });
        return () => {
            active = false;
        };
    }, [tick]);

    const flip = async () => {
        if (!st || busy) return;
        const turnOn = !st.required;
        const ok = await confirmDialog(
            turnOn
                ? {
                    title: "Require phone verification?",
                    message: `People must confirm their number with a code before they can book, pay, accept jobs, go online or request payouts. ${st.unverified} account${st.unverified === 1 ? "" : "s"} will be asked at next use.`,
                    confirmText: "Turn on",
                }
                : {
                    title: "Turn off phone verification?",
                    message: "Anyone can then book, pay, accept jobs, go online and request payouts without confirming their number. Use this only while testing, and turn it back on before launch.",
                    confirmText: "Turn off",
                    danger: true,
                }
        );
        if (!ok) return;

        setBusy(true);
        const { error } = await supabase.rpc("admin_set_phone_verification", { p_on: turnOn });
        setBusy(false);
        if (error) {
            await alertDialog({ title: "Could not change this", message: friendlyError(error.message) });
            return;
        }
        toast(turnOn ? "Phone verification is now required" : "Phone verification is now off", { tone: turnOn ? "ok" : "warn" });
        setTick((t) => t + 1);
    };

    return (
        <section className="bg-white rounded-2xl shadow p-4 space-y-3">
            <div className="flex items-start gap-3">
                <Tile name="phone" color={st?.required ? "#059669" : "#d97706"} />
                <div className="flex-1">
                    <p className="font-bold">Require phone verification</p>
                    <p className="text-xs text-gray-700">
                        {!st
                            ? failed
                                ? "Could not read this setting."
                                : "Loading..."
                            : st.required
                                ? "On. Until a number is confirmed with a code, a person cannot book, pay, accept jobs, go online or request payouts."
                                : "Off. Nobody is asked to confirm their number. Use this only while testing."}
                    </p>
                </div>
                {st && <Pill text={st.required ? "On" : "Off"} color={st.required ? "#059669" : "#d97706"} />}
            </div>

            {st && (
                <p className="text-xs text-gray-700">
                    {st.verified} verified, {st.unverified} not verified yet.
                </p>
            )}

            {failed ? (
                <button onClick={() => setTick((t) => t + 1)} className="w-full bg-white border-2 border-indigo-200 font-bold rounded-xl p-3 active:scale-[0.98]">
                    Try again
                </button>
            ) : (
                <button
                    onClick={flip}
                    disabled={!st || busy}
                    className={`w-full font-bold rounded-xl p-3.5 disabled:opacity-60 active:scale-[0.98] flex items-center justify-center gap-2 ${st?.required ? "bg-white border-2 border-red-200 text-red-700" : "btn-shine grad-bg text-white shadow"
                        }`}
                >
                    {busy && <span className="w-4 h-4 rounded-full border-2 border-current/30 border-t-current animate-spin" />}
                    {st?.required ? "Turn off" : "Turn on"}
                </button>
            )}
        </section>
    );
}