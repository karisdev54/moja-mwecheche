"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Looks for the saved login directly, so the home page never loads the database library.
// The dashboard checks it properly, and sends anyone with an expired login to the login page.
export default function AutoRedirect() {
  const router = useRouter();
  useEffect(() => {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i) ?? "";
        if (/^sb-.+-auth-token$/.test(key) && localStorage.getItem(key)) {
          router.replace("/dashboard");
          return;
        }
      }
    } catch {
      // storage blocked: the person just sees the home page
    }
  }, [router]);
  return null;
}