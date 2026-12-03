"use client";
import { supabase } from "@/lib/supabase";

// Remembers that this person's phone is verified, so the app does not ask the database on every page
let okFor: string | null = null;

export const isPhoneOk = (uid: string) => okFor === uid;
export const phoneOk = (uid: string) => {
  okFor = uid;
};
export const forgetPhoneCheck = () => {
  okFor = null;
};

// Whether verification is switched on. Cached for a minute, and "on" if the answer cannot be read.
let reqAt = 0;
let reqVal = true;

export async function phoneRequired(): Promise<boolean> {
  if (Date.now() - reqAt < 60_000) return reqVal;
  const { data, error } = await supabase.rpc("phone_verification_required");
  if (!error && typeof data === "boolean") {
    reqVal = data;
    reqAt = Date.now();
  }
  return reqVal;
}

if (typeof window !== "undefined") {
  supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      okFor = null;
      reqAt = 0;
    }
  });
}
