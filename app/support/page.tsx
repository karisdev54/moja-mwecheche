"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Loader from "@/components/Loader";
import TicketList from "@/components/TicketList";
import { Icon, PageHeader } from "@/components/AdminUI";
import { RESPONSE_HOURS } from "@/lib/support";

export default function SupportPage() {
    const router = useRouter();
    const [ok, setOk] = useState(false);

    useEffect(() => {
        let active = true;
        (async () => {
            const { data: s } = await supabase.auth.getSession();
            if (!s.session) return router.replace("/login");
            const { data: p } = await supabase.from("profiles").select("role").eq("id", s.session.user.id).maybeSingle();
            if (!active) return;
            if (p?.role === "admin") return router.replace("/admin/support");
            setOk(true);
        })();
        return () => {
            active = false;
        };
    }, [router]);

    if (!ok) return <Loader full />;

    return (
        <main className="min-h-screen bg-gray-50 p-4 pb-28">
            <div className="max-w-md mx-auto space-y-5 text-gray-900">
                <PageHeader title="Help and requests" subtitle="Follow what you have sent us" href="/profile" />

                <Link href="/support/new" className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-4 shadow-xl active:scale-[0.98] flex items-center justify-center gap-2">
                    <Icon name="plus" className="w-5 h-5" />
                    New request
                </Link>

                <p className="text-xs text-gray-700">
                    We usually reply within {RESPONSE_HOURS} hours. You will get an alert in the app when we do, and you can add more details at any time.
                </p>

                <TicketList admin={false} />
            </div>
        </main>
    );
}