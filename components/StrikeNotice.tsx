"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Icon } from "@/components/AdminUI";

type S = { strikes: number; limit: number; days: number; hold_hours: number; hold_until: string | null };

export default function StrikeNotice() {
    const [s, setS] = useState<S | null>(null);

    useEffect(() => {
        let active = true;
        supabase.rpc("my_strikes").then(({ data }) => {
            if (active && data) setS(data as S);
        });
        return () => {
            active = false;
        };
    }, []);

    if (!s || (s.strikes === 0 && !s.hold_until)) return null;

    if (s.hold_until) {
        return (
            <div className="rounded-2xl bg-red-50 border border-red-200 text-red-800 p-3 space-y-1.5 text-sm">
                <p className="flex items-center gap-2 font-bold">
                    <Icon name="alert" className="w-4 h-4" />
                    Your account is on hold
                </p>
                <p>
                    You cannot go online until {new Date(s.hold_until).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}, after repeated late arrivals.
                </p>
                <Link href="/support/new" className="inline-block font-bold underline">
                    Think this is a mistake? Ask for help
                </Link>
            </div>
        );
    }

    return (
        <p className="flex items-start gap-2 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-sm font-semibold p-3">
            <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
            You have {s.strikes} late arrival{s.strikes === 1 ? "" : "s"} in the last {s.days} days. At {s.limit}, your account is put on hold for {s.hold_hours} hours. Tap
            &quot;I have arrived&quot; as soon as you reach the pickup.
        </p>
    );
}