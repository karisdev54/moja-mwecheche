"use client";
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";

export type Notice = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  created_at: string;
  read_at: string | null;
};
type Snap = { items: Notice[]; unread: number; ready: boolean };

const EMPTY: Snap = { items: [], unread: 0, ready: false };
let snap: Snap = EMPTY;
let uid: string | null = null;
let channel: ReturnType<typeof supabase.channel> | null = null;
let run = 0; // which start() call is the current one
let seq = 0; // makes every channel name unique
const subs = new Set<() => void>();

const emit = () => subs.forEach((f) => f());

function set(items: Notice[]) {
  snap = { items, unread: items.filter((n) => !n.read_at).length, ready: true };
  emit();
}

function dropChannel() {
  const ch = channel;
  channel = null;
  if (ch) void supabase.removeChannel(ch);
}

function stop() {
  run += 1; // cancels any start() that is still waiting on the network
  dropChannel();
  uid = null;
  if (snap !== EMPTY) {
    snap = EMPTY;
    emit();
  }
}

async function start() {
  const my = ++run;
  const { data: s } = await supabase.auth.getSession();
  if (my !== run) return; // a newer call took over

  const id = s.session?.user.id ?? null;
  if (!id) return stop();
  if (uid === id && channel) return; // already running for this person

  dropChannel();
  uid = id;

  const { data } = await supabase
    .from("notifications")
    .select("id,kind,title,body,href,created_at,read_at")
    .eq("user_id", id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (my !== run) return;
  set((data ?? []) as Notice[]);

  const ch = supabase
    .channel(`notifications-${id}-${++seq}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${id}` },
      (payload) => {
        const n = payload.new as Notice;
        if (snap.items.some((x) => x.id === n.id)) return;
        set([n, ...snap.items].slice(0, 50));
        toast(n.body ? `${n.title}. ${n.body}` : n.title, { href: n.href ?? "/notifications", ms: 4500 });
      }
    )
    .subscribe();

  if (my !== run) {
    void supabase.removeChannel(ch); // we were cancelled while connecting
    return;
  }
  channel = ch;
}

if (typeof window !== "undefined") {
  supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") stop();
    if (event === "SIGNED_IN" && subs.size > 0) setTimeout(() => void start(), 0);
  });
}

function subscribe(cb: () => void) {
  subs.add(cb);
  if (subs.size === 1) void start();
  return () => {
    subs.delete(cb);
    if (subs.size === 0) stop();
  };
}

export function useNotifications(): Snap {
  return useSyncExternalStore(subscribe, () => snap, () => EMPTY);
}

export async function markRead(ids?: string[]) {
  const stamp = new Date().toISOString();
  set(snap.items.map((n) => (!n.read_at && (!ids || ids.includes(n.id)) ? { ...n, read_at: stamp } : n)));
  await supabase.rpc("mark_notifications_read", { p_ids: ids ?? null });
}

export async function clearAll() {
  set([]);
  await supabase.rpc("clear_my_notifications");
}