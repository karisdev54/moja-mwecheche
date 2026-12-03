"use client";
import { supabase } from "@/lib/supabase";
import { friendlyError } from "@/lib/net";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export type PushState = "unsupported" | "no-key" | "denied" | "off" | "on";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function toKey(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (!PUBLIC_KEY) return "no-key";
  if (Notification.permission === "denied") return "denied";
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    return sub && Notification.permission === "granted" ? "on" : "off";
  } catch {
    return "off";
  }
}

// Must be called from a tap, because browsers only allow the permission question after a tap
export async function enablePush(): Promise<{ ok: boolean; message?: string }> {
  if (!pushSupported()) return { ok: false, message: "This browser cannot show alerts when the app is closed." };
  if (!PUBLIC_KEY) return { ok: false, message: "Alerts are not set up yet." };

  const perm = await Notification.requestPermission();
  if (perm !== "granted") {
    return { ok: false, message: perm === "denied" ? "Alerts are blocked. Allow notifications in your browser settings." : "You did not allow alerts." };
  }

  try {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000)),
    ]);
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: toKey(PUBLIC_KEY) as unknown as BufferSource,
      });
    }
    const j = sub.toJSON();
    if (!j.endpoint || !j.keys?.p256dh || !j.keys.auth) return { ok: false, message: "Could not turn on alerts. Please try again." };

    const { error } = await supabase.rpc("save_push_subscription", {
      p_endpoint: j.endpoint,
      p_p256dh: j.keys.p256dh,
      p_auth: j.keys.auth,
      p_agent: navigator.userAgent.slice(0, 200),
    });
    if (error) return { ok: false, message: friendlyError(error.message) };
    return { ok: true };
  } catch {
    return { ok: false, message: "Could not turn on alerts. Reload the page and try again." };
  }
}

// Turns alerts off on this phone for good
export async function disablePush(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await supabase.rpc("delete_push_subscription", { p_endpoint: sub.endpoint });
    await sub.unsubscribe();
  } catch {
    // nothing to undo
  }
}

// On logout: stop this phone receiving the old account's alerts. The phone keeps its permission,
// and the next person who logs in is attached automatically.
export async function forgetThisDevice(): Promise<void> {
  try {
    if (!pushSupported()) return;
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) await supabase.rpc("delete_push_subscription", { p_endpoint: sub.endpoint });
  } catch {
    // logging out must never fail because of alerts
  }
}