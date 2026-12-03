"use client";
import { HAS_OPTIONAL, openConsent } from "@/lib/consent";

// A footer link so people can change their mind at any time
export default function CookieSettingsButton({ className }: { className?: string }) {
  if (!HAS_OPTIONAL) return null;
  return (
    <button type="button" onClick={openConsent} className={className ?? "underline font-semibold text-indigo-700"}>
      Cookie settings
    </button>
  );
}