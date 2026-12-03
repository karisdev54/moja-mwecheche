"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { isPhoneOk, phoneOk, phoneRequired } from "@/lib/phoneGate";

const FREE = ["/", "/login", "/goodbye", "/terms", "/privacy", "/suspended", "/reset-password", "/verify-phone"];
const FREE_PREFIX = ["/profile", "/admin", "/auth", "/support", "/report"]; // Profile stays open so the number can be fixed, or the person can log out

// Sends a customer or driver to the verification page until their phone is confirmed
export default function PhoneGate() {
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (FREE.includes(path) || FREE_PREFIX.some((p) => path.startsWith(p))) return;
    let active = true;
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user.id;
      if (!uid || isPhoneOk(uid)) return;

      // The switch is off: nobody is asked to verify
      if (!(await phoneRequired())) return;
      if (!active) return;

      const { data } = await supabase.from("profiles").select("role,phone_verified_at").eq("id", uid).maybeSingle();
      if (!active || !data) return;
      if (data.role === "admin" || data.phone_verified_at) {
        phoneOk(uid);
        return;
      }
      router.replace(`/verify-phone?next=${encodeURIComponent(path)}`);
    })();
    return () => {
      active = false;
    };
  }, [path, router]);

  return null;
}