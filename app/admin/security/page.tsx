"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Loader from "@/components/Loader";
import { Empty, Icon, PageHeader, Pill, Tile } from "@/components/AdminUI";
import { alertDialog, confirmDialog } from "@/lib/dialog";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";
import { LEGAL } from "@/lib/legal";
import PhoneVerifySwitch from "@/components/PhoneVerifySwitch";

type Factor = { id: string; friendly_name?: string | null; status: string; created_at: string };
type Person = { id: string; full_name: string | null; email: string | null; factors: number };
type Enroll = { id: string; qr: string; secret: string };
type Data = { factors: Factor[]; level: string; required: boolean; people: Person[] };

async function fetchAll(): Promise<Data | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data: p } = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
  if (p?.role !== "admin") return null;
  const [f, a, r, o] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.rpc("mfa_required"),
    supabase.rpc("admin_mfa_overview"),
  ]);
  return {
    factors: ((f.data?.all ?? []) as Factor[]).filter((x) => x.status === "verified"),
    level: a.data?.currentLevel ?? "aal1",
    required: r.data === true,
    people: (o.data ?? []) as Person[],
  };
}

const spaced = (s: string) => s.replace(/(.{4})/g, "$1 ").trim();

export default function SecurityPage() {
  const [d, setD] = useState<Data | null | "denied">(null);
  const [enroll, setEnroll] = useState<Enroll | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let active = true;
    fetchAll().then((r) => active && setD(r ?? "denied"));
    return () => {
      active = false;
    };
  }, []);

  const refresh = async () => {
    const r = await fetchAll();
    setD(r ?? "denied");
  };

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setMsg("");
    // Clear any half-finished setup first, so the new QR code is the only one
    const { data: all } = await supabase.auth.mfa.listFactors();
    for (const f of (all?.all ?? []) as Factor[]) {
      if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Authenticator ${new Date().toLocaleDateString([], { day: "numeric", month: "short" })} ${Math.random().toString(36).slice(2, 6)}`,
    });
    setBusy(false);
    if (error || !data) return setMsg(friendlyError(error?.message ?? "Could not start the setup."));
    setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    setCode("");
  };

  const finish = async () => {
    if (!enroll || busy) return;
    if (!/^\d{6}$/.test(code)) return setMsg("Type the 6-digit code from your app.");
    setBusy(true);
    setMsg("");
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enroll.id, code });
    setBusy(false);
    if (error) {
      setCode("");
      return setMsg("That code is not right, or it has expired. Wait for the next code and try again.");
    }
    setEnroll(null);
    setCode("");
    toast("Two-step sign-in is on for your account", { tone: "ok", ms: 4000 });
    await refresh();
  };

  const cancel = async () => {
    if (enroll) await supabase.auth.mfa.unenroll({ factorId: enroll.id });
    setEnroll(null);
    setCode("");
    setMsg("");
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Key copied", { tone: "ok", ms: 2000 });
    } catch {
      toast("Could not copy", { tone: "warn", ms: 2000 });
    }
  };

  const remove = async (f: Factor) => {
    if (d === null || d === "denied") return;
    if (d.required && d.factors.length <= 1) {
      await alertDialog({
        title: "Add another device first",
        message: "Two-step sign-in is required for admins. Removing your only device would lock you out. Add a second device, then remove this one.",
      });
      return;
    }
    const ok = await confirmDialog({
      title: "Remove this device?",
      message: "You will no longer be able to use it for the sign-in code.",
      confirmText: "Remove",
      danger: true,
    });
    if (!ok) return;
    const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
    if (error) {
      await alertDialog({ title: "Could not remove", message: friendlyError(error.message) });
      return;
    }
    toast("Device removed", { tone: "warn" });
    await refresh();
  };

  const toggle = async (on: boolean) => {
    const ok = await confirmDialog(
      on
        ? {
          title: "Require two-step sign-in for every admin?",
          message: "From now on, an admin without the sign-in code cannot use any admin tool. Every admin already has an authenticator set up.",
          confirmText: "Require it",
        }
        : { title: "Stop requiring two-step sign-in?", message: "Admin accounts will be protected by the password alone again.", confirmText: "Turn off", danger: true }
    );
    if (!ok) return;
    const { error } = await supabase.rpc("admin_set_mfa_required", { p_on: on });
    if (error) {
      await alertDialog({ title: "Could not change this", message: friendlyError(error.message) });
      return;
    }
    toast(on ? "Two-step sign-in is now required" : "Two-step sign-in is no longer required", { tone: on ? "ok" : "warn" });
    await refresh();
  };

  if (d === null) return <Loader full />;
  if (d === "denied") {
    return (
      <p className="p-6">
        Not authorized. <Link href="/login" className="underline">Log in as admin</Link>
      </p>
    );
  }

  const protectedNow = d.factors.length > 0;
  const allSet = d.people.length > 0 && d.people.every((p) => p.factors > 0);

  return (
    <main className="min-h-screen bg-gray-50 p-4 pb-12">
      <div className="max-w-xl mx-auto space-y-5 text-gray-900">
        <PageHeader title="Security" subtitle="Protect admin access with a sign-in code" />

        <section
          className="relative overflow-hidden rounded-3xl p-5 text-white shadow-xl sheen flex items-start gap-4"
          style={{ background: "linear-gradient(135deg,#312e81 0%,#4338ca 50%,#0e7490 100%)" }}
        >
          <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Icon name="shield" className="w-6 h-6" />
          </span>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/80">Your account</p>
            <p className="text-2xl font-extrabold tracking-tight">{protectedNow ? "Two-step sign-in is on" : "Not protected yet"}</p>
            <p className="text-sm text-white/85">
              {protectedNow
                ? `${d.factors.length} device${d.factors.length === 1 ? "" : "s"} can confirm your sign-in.`
                : "Add an authenticator app so a stolen password is not enough to get in."}
            </p>
          </div>
        </section>

        {enroll ? (
          <section className="bg-white rounded-2xl shadow p-4 space-y-4">
            <p className="font-bold">Set up your authenticator app</p>
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                <span>Install an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator.</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                <span>Scan this code with the app, or type the key under it.</span>
              </li>
            </ol>

            <div className="flex justify-center">
              {/* A white box keeps the code scannable in dark mode */}
              <div className="rounded-2xl p-3 bg-white border border-indigo-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={enroll.qr} alt="Authenticator QR code" width={200} height={200} />
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-indigo-50 p-3">
              <p className="flex-1 min-w-0 font-mono text-sm font-bold break-all">{spaced(enroll.secret)}</p>
              <button onClick={() => copy(enroll.secret)} aria-label="Copy key" className="w-9 h-9 rounded-lg bg-white text-indigo-700 flex items-center justify-center shrink-0 active:scale-90">
                <Icon name="copy" className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="flex gap-3 text-sm">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">3</span>
                <span>Type the 6-digit code the app shows.</span>
              </p>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                className="w-full border-2 border-indigo-200 rounded-2xl p-3.5 text-center text-2xl font-extrabold tracking-[0.35em] bg-white"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setMsg("");
                }}
              />
            </div>

            {msg && (
              <p className="slide-in flex items-start gap-2 rounded-xl bg-red-50 text-red-700 text-sm font-semibold p-3">
                <Icon name="alert" className="w-4 h-4 mt-0.5" />
                {msg}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={finish}
                disabled={busy}
                className="btn-shine grad-bg text-white font-bold rounded-xl p-3.5 disabled:opacity-60 active:scale-95 flex items-center justify-center gap-2"
              >
                {busy && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                {busy ? "Checking..." : "Turn on"}
              </button>
              <button onClick={cancel} className="bg-white border-2 border-indigo-200 font-bold rounded-xl p-3.5 active:scale-95">
                Cancel
              </button>
            </div>
          </section>
        ) : (
          <section className="bg-white rounded-2xl shadow p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Tile name="device" color="#4338ca" />
              <div className="flex-1">
                <p className="font-bold">Your devices</p>
                <p className="text-xs text-gray-700">Add two, so a lost phone never locks you out.</p>
              </div>
            </div>

            {d.factors.length === 0 ? (
              <Empty icon="shield" title="No device yet" text="Set up an authenticator app to turn on two-step sign-in." />
            ) : (
              d.factors.map((f, i) => (
                <div key={f.id} className="flex items-center gap-3 rounded-xl border border-indigo-100 p-3">
                  <Tile name="device" color="#059669" size="w-9 h-9" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{f.friendly_name || `Device ${i + 1}`}</p>
                    <p className="text-xs text-gray-700">Added {new Date(f.created_at).toLocaleDateString()}</p>
                  </div>
                  <button
                    onClick={() => void remove(f)}
                    aria-label="Remove this device"
                    className="w-9 h-9 rounded-full bg-white border-2 border-red-200 text-red-600 flex items-center justify-center active:scale-90"
                  >
                    <Icon name="trash" className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}

            {msg && (
              <p className="slide-in flex items-start gap-2 rounded-xl bg-red-50 text-red-700 text-sm font-semibold p-3">
                <Icon name="alert" className="w-4 h-4 mt-0.5" />
                {msg}
              </p>
            )}

            <button
              onClick={start}
              disabled={busy || (protectedNow && d.level !== "aal2")}
              className="btn-shine grad-bg w-full text-white font-bold rounded-xl p-3.5 shadow disabled:opacity-60 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {busy && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
              {protectedNow ? "Add another device" : "Set up an authenticator app"}
            </button>
          </section>
        )}

        {d.people.length > 0 && (
          <section className="bg-white rounded-2xl shadow p-4 space-y-3">
            <p className="font-bold">Admin team</p>
            {d.people.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{p.full_name || "Admin"}</p>
                  <p className="text-xs text-gray-700 truncate">{p.email}</p>
                </div>
                <Pill text={p.factors > 0 ? "Protected" : "Not set up"} color={p.factors > 0 ? "#059669" : "#d97706"} />
              </div>
            ))}
          </section>
        )}

        <section className="bg-white rounded-2xl shadow p-4 space-y-3">
          <div className="flex items-start gap-3">
            <Tile name="lock" color={d.required ? "#059669" : "#d97706"} />
            <div className="flex-1">
              <p className="font-bold">Require it for every admin</p>
              <p className="text-xs text-gray-700">
                {d.required
                  ? "On. Admin tools only work after the sign-in code, for everyone."
                  : "Off. Admins can still use the tools with only a password."}
              </p>
            </div>
            <Pill text={d.required ? "On" : "Off"} color={d.required ? "#059669" : "#d97706"} />
          </div>

          {!d.required && !allSet && (
            <p className="text-xs rounded-xl bg-amber-50 text-amber-900 font-semibold p-3">
              Every admin must set up an authenticator before you can turn this on.
            </p>
          )}

          <button
            onClick={() => void toggle(!d.required)}
            disabled={d.level !== "aal2" || (!d.required && !allSet)}
            className={`w-full font-bold rounded-xl p-3.5 disabled:opacity-50 active:scale-[0.98] ${d.required ? "bg-white border-2 border-red-200 text-red-700" : "btn-shine grad-bg text-white shadow"
              }`}
          >
            {d.required ? "Turn off" : "Require for every admin"}
          </button>
          {d.level !== "aal2" && <p className="text-xs text-gray-700">Set up your own device above first.</p>}
        </section>
        <PhoneVerifySwitch />
        <section className="bg-white rounded-2xl shadow p-4 space-y-2">
          <p className="font-bold">If someone loses their phone</p>
          <p className="text-sm text-gray-800">
            There are no recovery codes, so keep a second device registered. The project owner can clear one person&apos;s devices in the Supabase SQL Editor, and then they can set up a new one:
          </p>
          <pre className="rounded-xl bg-indigo-50 p-3 text-xs overflow-x-auto font-mono">{`delete from auth.mfa_factors
           where user_id = (select id from auth.users where email = '${LEGAL.email}');`}</pre>
        </section>
      </div>

    </main>
  );
}