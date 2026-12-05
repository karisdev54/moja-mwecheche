"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BackButton({ fallback = "/" }: { fallback?: string }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);

    const go = () => {
        if (busy) return;
        setBusy(true);
        // There is a page before this one: go back to it
        if (window.history.length > 1) {
            router.back();
            setTimeout(() => setBusy(false), 600);
            return;
        }
        // Opened on its own: close this tab if the browser allows it, otherwise go home
        window.close();
        setTimeout(() => {
            router.push(fallback);
            setBusy(false);
        }, 250);
    };

    return (
        <button type="button" onClick={go} aria-label="Go back" title="Go back" className="legal-back">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5" />
                <path d="m12 19-7-7 7-7" />
            </svg>
        </button>
    );
}