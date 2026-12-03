"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Pill } from "@/components/AdminUI";
import { alertDialog, confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";

type Row = { driver_id: string; full_name: string | null; phone: string | null; strikes: number; hold_until: string | null };

export default function StrikeOverview() {
    const [rows, setRows] = useState<Row[]>([]);
    const [tick, setTick] = useState(0);

    const load = useCallback(async () => {
        const { data } = await supabase.rpc("admin_strike_overview");
        setRows((data ?? []) as Row[]);
    }, []);

    useEffect(() => {
        let active = true;
        supabase.rpc("admin_strike_overview").then(({ data }) => {
            if (active) setRows((data ?? []) as Row[]);
        });
        return () => {
            active = false;
        };
    }, [tick]);

    const clear = async (r: Row) => {
        const ok = await confirmDialog({
            title: `Clear ${r.full_name || "this driver"}'s late arrivals?`,
            message: "This lifts any hold and resets the count. The driver is told.",
            confirmText: "Clear",
        });
        if (!ok) return;
        const { error } = await supabase.rpc("admin_clear_strikes", { p_driver: r.driver_id });
        if (error) return alertDialog({ title: "Could not clear", message: friendlyError(error.message) });
        toast("Cleared", { tone: "ok" });
        await load();
        setTick((t) => t + 1);
    };

    if (rows.length === 0) return null;

    return (
        <section className="bg-white rounded-2xl shadow p-4 space-y-3">
            <p className="font-bold">Late arrivals (recent)</p>
            {rows.map((r) => (
                <div key={r.driver_id} className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate">{r.full_name || "Driver"}</p>
                        <p className="text-xs text-gray-700">{r.phone}</p>
                    </div>
                    <Pill text={`${r.strikes} late`} color={r.hold_until ? "#dc2626" : "#d97706"} />
                    {r.hold_until && <Pill text="On hold" color="#dc2626" />}
                    <button onClick={() => clear(r)} className="text-xs font-bold text-indigo-700 underline">
                        Clear
                    </button>
                </div>
            ))}
        </section>
    );
}