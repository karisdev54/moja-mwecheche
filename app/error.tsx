"use client";
import { useEffect } from "react";
import Link from "next/link";
import { reportError } from "@/lib/report";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    void reportError(error.message || "Screen crashed", error.stack ?? null);
  }, [error]);

  return (
    <main className="min-h-dvh flex items-center justify-center p-5" style={{ background: "var(--bg)" }}>
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden text-gray-900 pop-in">
        <div className="h-1.5" style={{ background: "linear-gradient(90deg,#dc2626,#f97316)" }} />
        <div className="p-6 text-center space-y-4">
          <h1 className="text-xl font-extrabold">Something went wrong</h1>
          <p className="text-sm text-gray-700">We have been told about it. Please try again, and if it keeps happening, go back home.</p>
          <div className="space-y-2">
            <button onClick={reset} className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-3.5 active:scale-[0.98]">
              Try again
            </button>
            <Link href="/dashboard" className="block w-full bg-white border-2 border-indigo-200 font-bold rounded-2xl p-3 active:scale-[0.98]">
              Back home
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}