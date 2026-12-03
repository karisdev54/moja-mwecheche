"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useRole } from "@/lib/role";

const FREE = ["/auth/mfa", "/admin/security", "/login", "/goodbye", "/terms", "/privacy", "/suspended"];

// Sends an admin to the code screen when their session has not passed it yet
export default function MfaGate() {
  const router = useRouter();
  const path = usePathname();
  const role = useRole();

  useEffect(() => {
    if (role !== "admin") return;
    let active = true;
    (async () => {
      const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (!active || !data) return;

      if (data.nextLevel === "aal2" && data.currentLevel !== "aal2") {
        if (path !== "/auth/mfa") router.replace(`/auth/mfa?next=${encodeURIComponent(path)}`);
        return;
      }

      if (data.nextLevel === "aal1") {
        // No authenticator yet: when the switch is on, the admin must set one up first
        const { data: on } = await supabase.rpc("mfa_required");
        if (active && on === true && !FREE.includes(path)) router.replace("/admin/security");
      }
    })();
    return () => {
      active = false;
    };
  }, [role, path, router]);

  return null;
}