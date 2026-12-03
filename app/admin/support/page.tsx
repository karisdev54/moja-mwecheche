"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Loader from "@/components/Loader";
import StrikeOverview from "@/components/StrikeOverview";
import TicketList from "@/components/TicketList";
import { PageHeader } from "@/components/AdminUI";

export default function AdminSupportPage() {
    const router = useRouter();
    const [ok, setOk] = useState(false);

    useEffect(() => {
        let active = true;
        (async () => {
            const { data: s } = await supabase.auth.getSession();
            if (!s.session) return router.replace("/login");
            const { data: p } = await supabase.from("profiles").select("role").eq("id", s.session.user.id).maybeSingle();
            if (!active) return;
            if (p?.role !== "admin") return router.replace("/dashboard");
            setOk(true);
        })();
        return () => {
            active = false;
        };
    }, [router]);

    if (!ok) return <Loader full />;

    return (
        <main className="min-h-screen bg-gray-50 p-4 pb-12">
            <div className="max-w-2xl mx-auto space-y-5 text-gray-900">
                <PageHeader title="Support desk" subtitle="Requests and reports from users" />
                <TicketList admin />
                <StrikeOverview />
            </div>
        </main>
    );
}