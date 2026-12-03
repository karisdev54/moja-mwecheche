"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Icon } from "@/components/AdminUI";
import { alertDialog, confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";
import { driverIsLate, lateAtMs } from "@/lib/trust";

type B = { id: string; status: string; paid: boolean; scheduled_at: string; paid_at: string | null; arrived_at: string | null };

export default function DriverLateBox({ booking: b, lateMin, onChanged }: { booking: B; lateMin: number; onChanged: () => void }) {
    const [now, setNow] = useState(0);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const tick = () => setNow(Date.now());
        const t0 = setTimeout(tick, 0);
        const t = setInterval(tick, 30000);
        return () => {
            clearTimeout(t0);
            clearInterval(t);
        };
    }, []);

    if (b.status !== "accepted" || !b.paid || now === 0) return null;

    if (b.arrived_at) {
        return (
            <p className="flex items-center gap-2 rounded-xl bg-green-50 text-green-800 text-sm font-semibold p-3">
                <Icon name="check" className="w-4 h-4" />
                Your driver has arrived. Give them your start code.
            </p>
        );
    }

    const scheduled = new Date(b.scheduled_at).getTime();
    const paid = b.paid_at ? new Date(b.paid_at).getTime() : null;
    const late = driverIsLate(scheduled, paid, null, lateMin, now);
    const lateAt = new Date(lateAtMs(scheduled, paid, lateMin));

    const cancel = async () => {
        if (busy) return;
        const ok = await confirmDialog({
            title: "Cancel with a full refund?",
            message: "Your driver is late. You will get all of your money back to M-Pesa, and you will not be charged a fee.",
            confirmText: "Cancel and refund",
            cancelText: "Keep waiting",
            danger: true,
        });
        if (!ok) return;
        setBusy(true);
        const { error } = await supabase.rpc("customer_driver_late", { p_booking: b.id });
        setBusy(false);
        if (error) {
            await alertDialog({ title: "Could not cancel", message: friendlyError(error.message) });
            return;
        }
        toast("Cancelled. Your refund is on its way.", { tone: "ok" });
        onChanged();
    };

    if (!late) {
        return (
            <p className="text-xs text-gray-700">
                If your driver has not arrived by {lateAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}, you can cancel for a full refund.
            </p>
        );
    }

    return (
        <div className="rounded-xl bg-amber-50 border border-amber-300 text-amber-900 p-3 space-y-2">
            <p className="flex items-start gap-2 text-sm font-semibold">
                <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
                Your driver is late. You can cancel now and get a full refund.
            </p>
            <button
                onClick={cancel}
                disabled={busy}
                className="w-full bg-white border-2 border-amber-400 text-amber-900 font-bold rounded-lg p-2.5 disabled:opacity-60 active:scale-[0.98] flex items-center justify-center gap-2"
            >
                {busy && <span className="w-4 h-4 rounded-full border-2 border-amber-300 border-t-amber-800 animate-spin" />}
                Cancel with full refund
            </button>
        </div>
    );
}