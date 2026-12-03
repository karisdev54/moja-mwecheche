"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Icon } from "@/components/AdminUI";
import { alertDialog, confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";
import { canMarkNoShow } from "@/lib/trust";

const clock = (ms: number) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function ArrivalActions({
    bookingId,
    arrivedAt,
    canStart,
    startsIn,
    waitMin,
    onStart,
    onChanged,
}: {
    bookingId: string;
    arrivedAt: string | null;
    canStart: boolean;
    startsIn: string;
    waitMin: number;
    onStart: () => void;
    onChanged: () => void;
}) {
    const [busy, setBusy] = useState<"arrive" | "noshow" | null>(null);
    const [now, setNow] = useState(0);
    const arrivedMs = arrivedAt ? new Date(arrivedAt).getTime() : null;

    useEffect(() => {
        if (arrivedMs === null) return;
        const tick = () => setNow(Date.now());
        const t0 = setTimeout(tick, 0);
        const t = setInterval(tick, 1000);
        return () => {
            clearTimeout(t0);
            clearInterval(t);
        };
    }, [arrivedMs]);

    const arrive = async () => {
        if (busy) return;
        setBusy("arrive");
        const { error } = await supabase.rpc("driver_arrived", { p_booking: bookingId });
        setBusy(null);
        if (error) {
            await alertDialog({ title: "Could not confirm your arrival", message: friendlyError(error.message) });
            return;
        }
        toast("Arrival confirmed. Ask the customer for their start code.", { tone: "ok" });
        onChanged();
    };

    const noShow = async () => {
        if (busy) return;
        const ok = await confirmDialog({
            title: "Mark the customer as a no-show?",
            message: "You waited and the customer did not come. The trip is cancelled, you earn the cancellation fee, and the rest of the payment is refunded to the customer.",
            confirmText: "Mark no-show",
            cancelText: "Keep waiting",
            danger: true,
        });
        if (!ok) return;
        setBusy("noshow");
        const { error } = await supabase.rpc("driver_no_show", { p_booking: bookingId });
        setBusy(null);
        if (error) {
            await alertDialog({ title: "Could not mark a no-show", message: friendlyError(error.message) });
            return;
        }
        toast("No-show recorded. You earn the cancellation fee.", { tone: "ok" });
        onChanged();
    };

    if (!canStart) {
        return (
            <button disabled className="w-full btn-shine grad-bg text-white font-bold rounded-xl p-3.5 opacity-50">
                {`Starts in ${startsIn}`}
            </button>
        );
    }

    if (!arrivedAt) {
        return (
            <div className="space-y-2">
                <button
                    onClick={arrive}
                    disabled={busy !== null}
                    className="btn-shine grad-bg w-full text-white font-bold rounded-xl p-3.5 shadow-lg disabled:opacity-60 active:scale-[0.98] flex items-center justify-center gap-2"
                >
                    {busy === "arrive" ? (
                        <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    ) : (
                        <Icon name="pin" className="w-4 h-4" />
                    )}
                    {busy === "arrive" ? "Checking your location..." : "I have arrived"}
                </button>
                <p className="text-xs text-gray-700">Tap this when you reach the pickup place. You need to be close to it, and you cannot start the trip before.</p>
            </div>
        );
    }

    const wait = now > 0 ? arrivedMs! + waitMin * 60000 - now : null;
    const ready = now > 0 && canMarkNoShow(arrivedMs, waitMin, now);

    return (
        <div className="space-y-2">
            <p className="flex items-center gap-2 rounded-xl bg-green-50 text-green-800 text-sm font-semibold p-3">
                <Icon name="check" className="w-4 h-4" />
                You arrived at {new Date(arrivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. Ask the customer for their start code.
            </p>
            <button onClick={onStart} className="btn-shine grad-bg w-full text-white font-bold rounded-xl p-3.5 shadow-lg active:scale-[0.98]">
                Start job
            </button>
            {ready ? (
                <button
                    onClick={noShow}
                    disabled={busy !== null}
                    className="w-full bg-white border-2 border-red-200 text-red-700 font-bold rounded-xl p-3 disabled:opacity-60 active:scale-[0.98] flex items-center justify-center gap-2"
                >
                    {busy === "noshow" && <span className="w-4 h-4 rounded-full border-2 border-red-200 border-t-red-600 animate-spin" />}
                    Customer did not show up
                </button>
            ) : (
                wait !== null && (
                    <p className="text-xs text-gray-700">If the customer does not come, you can mark a no-show in {clock(wait)}.</p>
                )
            )}
        </div>
    );
}