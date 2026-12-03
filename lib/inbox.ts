"use client";
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

export type Inbox = {
  drivers_pending: number;
  cars_pending: number;
  refunds_count: number;
  refunds_amount: number;
  reports_open: number;
  reports_safety: number;
  owed_total: number;
  owed_drivers: number;
  stuck_payments: number;
  payout_requests: number;
  payout_requests_amount: number;
  recon_issues: number;
};

export const inboxTotal = (i: Inbox) =>
  (i.drivers_pending ?? 0) +
  (i.cars_pending ?? 0) +
  (i.refunds_count ?? 0) +
  (i.reports_open ?? 0) +
  (i.payout_requests ?? 0) +
  (i.recon_issues ?? 0);
  // One shared copy of the data and one timer, however many components use it
let state: Inbox | null = null;
let notAdmin = false;
let timer: ReturnType<typeof setInterval> | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function load() {
  if (notAdmin) return;
  supabase.rpc("admin_inbox").then(({ data, error }) => {
    if (error) return; // a network hiccup: try again later
    if (data) {
      state = data as Inbox;
      emit();
    } else {
      state = null;
      notAdmin = true; // a customer or driver: nothing to watch
      stop();
      emit();
    }
  });
}

function start() {
  if (timer || notAdmin) return;
  load();
  timer = setInterval(load, 30000);
  window.addEventListener("focus", load);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = undefined;
  window.removeEventListener("focus", load);
}

function subscribe(cb: () => void) {
  subs.add(cb);
  start();
  return () => {
    subs.delete(cb);
    if (subs.size === 0) stop();
  };
}

if (typeof window !== "undefined") {
  supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      state = null;
      notAdmin = false;
      emit();
      return;
    }
    // A new session or a confirmed code can turn "not an admin" into "admin"
    if (event === "SIGNED_IN" || event === "MFA_CHALLENGE_VERIFIED" || event === "TOKEN_REFRESHED") {
      notAdmin = false;
      if (subs.size > 0) {
        start();
        load();
      }
    }
  });
}

// Work waiting for the admin. Null for everyone else.
export function useInbox(): Inbox | null {
  return useSyncExternalStore(subscribe, () => state, () => null);
}