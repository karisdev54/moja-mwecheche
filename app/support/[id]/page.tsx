"use client";
import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Loader from "@/components/Loader";
import TicketThread from "@/components/TicketThread";
import { PageHeader } from "@/components/AdminUI";

function View() {
    const { id } = useParams<{ id: string }>();
    const isNew = useSearchParams().get("new") === "1";
    const valid = /^[0-9a-f-]{36}$/i.test(id ?? "");

    return (
        <main className="min-h-screen bg-gray-50 p-4 pb-12">
            <div className="max-w-md mx-auto space-y-5 text-gray-900">
                <PageHeader title="Your request" subtitle="Follow the conversation" href="/support" />
                {valid ? <TicketThread id={id} admin={false} isNew={isNew} /> : <p className="bg-white rounded-2xl shadow p-5 text-sm">We could not find this request.</p>}
            </div>
        </main>
    );
}

export default function SupportThreadPage() {
    return (
        <Suspense fallback={<Loader full />}>
            <View />
        </Suspense>
    );
}