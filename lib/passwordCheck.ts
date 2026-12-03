"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isNetworkError } from "@/lib/net";

let client: SupabaseClient | null = null;

// A separate, memory-only connection used ONLY to check a password.
// The main connection is never touched, so the person's current session, including an admin's verified one, stays as it is.
function checker(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "password-check" },
    });
  }
  return client;
}

export type CheckResult = "ok" | "wrong" | "limited" | "captcha" | "network";

export async function checkPassword(email: string, password: string, captchaToken?: string): Promise<CheckResult> {
  try {
    const c = checker();
    const { error } = await c.auth.signInWithPassword({ email, password, options: { captchaToken } });
    if (error) {
      if (isNetworkError(error.message)) return "network";
      if (/captcha/i.test(error.message)) return "captcha";
      if (/rate|too many/i.test(error.message)) return "limited";
      return "wrong";
    }
    // End the extra session this check created, so none are left behind
    await c.auth.signOut({ scope: "local" }).catch(() => undefined);
    return "ok";
  } catch (e) {
    return isNetworkError(e instanceof Error ? e.message : "") ? "network" : "wrong";
  }
}