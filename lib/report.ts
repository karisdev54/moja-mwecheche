"use client";
import { isNetworkError } from "@/lib/net";

const sent = new Set<string>();
let total = 0;

// Sends a problem to the server. Quiet about noise, and never breaks the app.
export async function reportError(message: string, stack?: string | null) {
  try {
    if (
      process.env.NODE_ENV !== "production" &&
      process.env.NEXT_PUBLIC_REPORT_DEV !== "true"
    )
      return;
    if (!message || isNetworkError(message)) return; // people going offline are not bugs
    if (
      /ResizeObserver loop|^Script error\.?$|AbortError|aborted/i.test(message)
    )
      return;
    const key = message.slice(0, 120);
    if (sent.has(key) || total >= 5) return; // at most 5 per page load, and each only once
    sent.add(key);
    total += 1;

    const { supabase } = await import("@/lib/supabase");
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    await fetch("/api/log", {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        message,
        stack: stack ?? null,
        path: window.location.pathname,
      }),
    });
  } catch {
    // reporting must never break the app
  }
}
