"use client";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { pushSupported } from "@/lib/push";

export default function PushSync() {
  useEffect(() => {
    let active = true;

    const sync = async () => {
      try {
        if (!pushSupported() || Notification.permission !== "granted") return;
        const { data: s } = await supabase.auth.getSession();
        if (!s.session || !active) return;
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        if (!sub) return;
        const j = sub.toJSON();
        if (!j.endpoint || !j.keys?.p256dh || !j.keys.auth) return;
        await supabase.rpc("save_push_subscription", {
          p_endpoint: j.endpoint,
          p_p256dh: j.keys.p256dh,
          p_auth: j.keys.auth,
          p_agent: navigator.userAgent.slice(0, 200),
        });
      } catch {
        // alerts are a bonus; never break the app
      }
    };

    sync();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") setTimeout(sync, 0);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return null;
}