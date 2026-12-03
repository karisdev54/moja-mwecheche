"use client";
import { useParams } from "next/navigation";
import TicketThread from "@/components/TicketThread";
import { PageHeader } from "@/components/AdminUI";

export default function AdminTicketPage() {
    const { id } = useParams<{ id: string }>();
    const valid = /^[0-9a-f-]{36}$/i.test(id ?? "");

    return (
        <main className="min-h-screen bg-gray-50 p-4 pb-12">
            <div className="max-w-2xl mx-auto space-y-5 text-gray-900">
                <PageHeader title="Request" subtitle="Reply and resolve" href="/admin/support" />
                {valid ? <TicketThread id={id} admin /> : <p className="bg-white rounded-2xl shadow p-5 text-sm">Not found.</p>}
            </div>
        </main>
    );
}