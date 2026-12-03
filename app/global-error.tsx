"use client";
import { useEffect } from "react";
import { reportError } from "@/lib/report";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    void reportError(error.message || "App crashed", error.stack ?? null);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Arial, Helvetica, sans-serif", background: "#f5f7ff", color: "#111827" }}>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ maxWidth: 360, width: "100%", background: "#fff", borderRadius: 24, padding: 24, textAlign: "center", boxShadow: "0 20px 50px rgba(67,56,202,.18)" }}>
            <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>Something went wrong</h1>
            <p style={{ fontSize: 14, margin: "0 0 18px", color: "#4b5563" }}>We have been told about it. Please try again.</p>
            <button
              onClick={reset}
              style={{ width: "100%", border: 0, borderRadius: 14, padding: 14, fontSize: 16, fontWeight: 700, color: "#fff", background: "linear-gradient(90deg,#4338ca,#0e7490)" }}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}