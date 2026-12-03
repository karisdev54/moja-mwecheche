"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AvatarEditor from "@/components/AvatarEditor";
import Loader from "@/components/Loader";
import { Icon, PageHeader, Pill } from "@/components/AdminUI";
import { checkUpload } from "@/lib/filecheck";
import { cleanName, friendlyDbError, nameProblem, normalizePhone, quoteProblem, simpleNameProblem } from "@/lib/validate";
import { friendlyError } from "@/lib/net";
import { forgetPhoneCheck, phoneRequired } from "@/lib/phoneGate";
import { toast } from "@/lib/toast";

function Field({
  icon,
  label,
  hint,
  badge,
  children,
}: {
  icon: string;
  label: string;
  hint?: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-gray-700">{label}</p>
        {badge}
      </div>
      <div className="relative">
        <span className="absolute inset-y-0 left-0 w-12 flex items-center justify-center text-indigo-500 pointer-events-none">
          <Icon name={icon} className="w-5 h-5" />
        </span>
        {children}
      </div>
      {hint && <p className="text-xs text-gray-700">{hint}</p>}
    </div>
  );
}

const INPUT = "w-full border-2 border-indigo-200 rounded-xl p-3 pl-12";

// Storage refusals are technical. Say what went wrong in plain words.
const pictureProblem = (m: string) =>
  /row-level security|violates|mime|not allowed|too large|exceeded|payload/i.test(m)
    ? "That picture was not accepted. Use a JPG, PNG or WebP photo under 2 MB."
    : friendlyError(m);

export default function EditProfilePage() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(null);
  const [role, setRole] = useState("customer");
  const [initial, setInitial] = useState("?");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [savedPhone, setSavedPhone] = useState(""); // the number as stored, to know when it changes
  const [verified, setVerified] = useState(false);
  const [quote, setQuote] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      // getSession reads this device, so a network blip never looks like "logged out"
      const { data: s } = await supabase.auth.getSession();
      const user = s.session?.user;
      if (!user) {
        if (active) router.replace("/login");
        return;
      }
      const { data: p, error } = await supabase
        .from("profiles")
        .select("full_name,phone,quote,avatar_url,role,phone_verified_at")
        .eq("id", user.id)
        .maybeSingle();
      if (!active) return;
      if (error || !p) {
        // Never open an empty form: saving it would wipe the real details
        setLoadError(friendlyError(error?.message ?? "Could not load your profile."));
        return;
      }
      setLoadError("");
      setUid(user.id);
      setRole(p.role ?? "customer");
      setInitial((p.full_name || user.email || "?").charAt(0).toUpperCase());
      setName(p.full_name ?? "");
      setPhone(p.phone ?? "");
      setSavedPhone(normalizePhone(p.phone ?? "") ?? (p.phone ?? ""));
      setVerified(!!p.phone_verified_at);
      setQuote(p.quote ?? "");
      setAvatar(p.avatar_url ?? null);
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, [router, tries]);

  // The cropper already gives us a 512x512 JPEG
  const onAvatar = async (file: File) => {
    if (!uid) return;
    setAvatarMsg("");

    const bad = await checkUpload(file, { pdf: false, maxMb: 2 });
    if (bad) return setAvatarMsg(bad);

    setAvatarBusy(true);
    const path = `${uid}/avatar.jpg`;
    const up = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    if (up.error) {
      setAvatarBusy(false);
      return setAvatarMsg(pictureProblem(up.error.message));
    }
    const url = `${supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
    const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", uid);
    setAvatarBusy(false);
    if (error) return setAvatarMsg(pictureProblem(friendlyDbError(error.message, error.code)));
    setAvatar(url);
    toast("Picture updated", { tone: "ok" });
  };

  const typedNorm = normalizePhone(phone);
  const isAdmin = role === "admin";
  const phoneChanged = !isAdmin && !!typedNorm && typedNorm !== savedPhone;

  const save = async () => {
    if (!uid || busy) return;
    setMsg("");

    const nErr = isAdmin ? simpleNameProblem(name) : nameProblem(name);
    if (nErr) return setMsg(nErr);

    const typed = phone.trim();
    const pNorm = typed ? normalizePhone(typed) : null;
    if (typed && !pNorm) return setMsg("Enter a valid Kenyan mobile number, e.g. 0712 345 678.");
    if (!typed && !isAdmin) return setMsg("Enter your phone number.");

    const qErr = quoteProblem(quote);
    if (qErr) return setMsg(qErr);

    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: cleanName(name), phone: pNorm, quote: cleanName(quote) || null })
      .eq("id", uid);
    setBusy(false);
    if (error) return setMsg(friendlyError(friendlyDbError(error.message, error.code)));

    // A new number must be confirmed with a code. The database has already reset the verification.
    if (phoneChanged && (await phoneRequired())) {
      forgetPhoneCheck();
      toast("Saved. Please confirm your new number with a code.", { tone: "ok", ms: 4500 });
      router.push("/verify-phone?next=%2Fprofile");
      return;
    }

    toast("Profile saved", { tone: "ok" });
    router.push("/profile");
  };

  if (loadError && !loaded) {
    return (
      <main className="min-h-dvh flex items-center justify-center p-5" style={{ background: "var(--bg)" }}>
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden text-gray-900 pop-in">
          <div className="h-1.5" style={{ background: "linear-gradient(90deg,#dc2626,#f97316)" }} />
          <div className="p-6 text-center space-y-4">
            <span
              className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{ background: "color-mix(in srgb, #dc2626 14%, var(--surface))", color: "#dc2626" }}
            >
              <Icon name="alert" className="w-7 h-7" size={28} />
            </span>
            <div>
              <h1 className="text-xl font-extrabold">Could not load your details</h1>
              <p className="text-sm text-gray-700 mt-1">{loadError}</p>
            </div>
            <button
              onClick={() => {
                setLoadError("");
                setTries((t) => t + 1);
              }}
              className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-3.5 active:scale-[0.98]"
            >
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!loaded) return <Loader full />;

  return (
    <main className="min-h-screen bg-gray-50 p-4 pb-12">
      <div className="max-w-md mx-auto space-y-5 text-gray-900 stagger">
        <PageHeader title="Edit profile" subtitle="Update your details and picture" href="/profile" />

        <section
          className="relative overflow-hidden rounded-3xl p-6 text-white shadow-xl sheen flex flex-col items-center gap-3"
          style={{ background: "linear-gradient(135deg,#312e81 0%,#4338ca 50%,#0e7490 100%)" }}
        >
          <div className="rounded-full p-1" style={{ background: "rgba(255,255,255,0.25)" }}>
            <AvatarEditor src={avatar} initial={initial} busy={avatarBusy} onFile={onAvatar} size={112} />
          </div>
          <p className="text-sm text-white/90">Tap your picture to change it</p>
          {avatarMsg && <p className="text-sm font-semibold text-amber-200 text-center">{avatarMsg}</p>}
        </section>

        <section className="bg-white rounded-2xl shadow p-4 space-y-4">
          <Field icon="user" label="Full name" hint={isAdmin ? undefined : "First and last name"}>
            <input
              className={INPUT}
              placeholder="Full name"
              maxLength={60}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>

          <Field
            icon="phone"
            label={isAdmin ? "Phone (optional)" : "Phone"}
            badge={
              !isAdmin && !phoneChanged && savedPhone ? (
                <Pill text={verified ? "Verified" : "Not verified"} color={verified ? "#059669" : "#d97706"} />
              ) : undefined
            }
            hint={
              phoneChanged
                ? "You will confirm this new number with a code after saving."
                : isAdmin
                  ? "Saved in one standard format"
                  : "We send booking updates and verification codes to this number."
            }
          >
            <input
              className={INPUT}
              type="tel"
              inputMode="tel"
              maxLength={20}
              placeholder="0712 345 678"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>

          {!isAdmin && !verified && !phoneChanged && savedPhone && (
            <Link
              href="/verify-phone?next=%2Fprofile%2Fedit"
              className="flex items-center justify-center gap-2 rounded-xl bg-white border-2 border-indigo-200 font-bold p-3 active:scale-[0.98]"
            >
              <Icon name="phone" className="w-4 h-4" />
              Verify this number
            </Link>
          )}

          <Field icon="edit" label="About you" hint="A short line, up to 140 characters. No links.">
            <input
              className={INPUT}
              maxLength={140}
              placeholder="A short line about you (optional)"
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
            />
          </Field>
        </section>

        {msg && (
          <p className="slide-in flex items-center gap-2 bg-white rounded-2xl shadow p-3 text-sm font-semibold text-red-700" style={{ borderLeft: "4px solid #dc2626" }}>
            <Icon name="alert" className="w-4 h-4 shrink-0" />
            {msg}
          </p>
        )}

        <button
          onClick={save}
          disabled={busy}
          className="btn-shine grad-bg w-full text-white font-bold rounded-2xl p-4 shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {busy && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
          {busy ? "Saving..." : phoneChanged ? "Save and verify number" : "Save changes"}
        </button>
      </div>
    </main>
  );
}