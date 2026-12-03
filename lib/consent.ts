"use client";
import { useSyncExternalStore } from "react";

export const GA_ID = /^[A-Z]{1,3}-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GA_ID ?? "") ? (process.env.NEXT_PUBLIC_GA_ID as string) : "";
export const ADS_ID = /^[A-Z]{1,3}-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ?? "") ? (process.env.NEXT_PUBLIC_GOOGLE_ADS_ID as string) : "";
export const HAS_OPTIONAL = Boolean(GA_ID || ADS_ID);

export type Consent = { analytics: boolean; marketing: boolean; at: string; v: number };
type S = { consent: Consent | null; panel: boolean; ready: boolean };

const KEY = "consent-v1";
const VERSION = 1;
const SERVER: S = { consent: null, panel: false, ready: false };
let state: S = SERVER;
const subs = new Set<() => void>();

function read(): Consent | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Consent;
    return c.v === VERSION ? c : null;
  } catch {
    return null;
  }
}

function snapshot(): S {
  if (!state.ready && typeof window !== "undefined") state = { consent: read(), panel: false, ready: true };
  return state;
}

function set(next: S) {
  state = next;
  subs.forEach((f) => f());
}

// Removes the cookies the tracking tools made, on this site and its parent domains
function clearTrackingCookies() {
  const parts = window.location.hostname.split(".");
  document.cookie.split(";").forEach((raw) => {
    const name = raw.split("=")[0].trim();
    if (!/^(_ga|_gid|_gcl|_gac|_gat)/.test(name)) return;
    const gone = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    document.cookie = gone;
    for (let i = 0; i < parts.length - 1; i++) document.cookie = `${gone}; domain=.${parts.slice(i).join(".")}`;
  });
}

export function saveConsent(analytics: boolean, marketing: boolean) {
  const before = snapshot().consent;
  const c: Consent = { analytics, marketing, at: new Date().toISOString(), v: VERSION };
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    // storage blocked: the choice lasts until the page closes
  }
  set({ consent: c, panel: false, ready: true });
  if ((before?.analytics && !analytics) || (before?.marketing && !marketing)) {
    clearTrackingCookies();
    window.location.reload(); // drops the tracking scripts that are already running
  }
}

export function openConsent() {
  set({ ...snapshot(), panel: true });
}

export function closeConsent() {
  set({ ...snapshot(), panel: false });
}

function subscribe(cb: () => void) {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

export function useConsent(): S {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER);
}