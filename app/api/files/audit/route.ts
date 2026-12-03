import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeEqual } from "@/lib/safe";
import { recordError } from "@/lib/logError";
import { kindOfBytes } from "@/lib/filecheck";

type Up = { id: string; bucket: string; name: string; mime: string | null; size: number | null; created_at: string };

const ALLOWED: Record<string, string[]> = {
  avatars: ["jpeg", "png", "webp"],
  "driver-docs": ["jpeg", "png", "webp", "pdf"],
};
const MAX_BYTES: Record<string, number> = { avatars: 2 * 1024 * 1024, "driver-docs": 5 * 1024 * 1024 };

// Reads only the first bytes of a file, never the whole thing
async function firstBytes(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url, { headers: { Range: "bytes=0-15" }, cache: "no-store" });
    if (!res.ok || !res.body) return null;
    const reader = res.body.getReader();
    const { value } = await reader.read();
    await reader.cancel();
    return value ? value.slice(0, 16) : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const expected = (process.env.WEBHOOK_SECRET ?? "").trim();
  const sent = (req.headers.get("x-webhook-secret") ?? "").trim();
  if (!expected || !safeEqual(sent, expected)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = await supabaseAdmin.rpc("recent_uploads", { p_minutes: 90 });
  if (error) {
    console.error("audit: could not list uploads:", error.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  const list = ((data ?? []) as Up[]).slice(0, 60);
  let checked = 0;
  let removed = 0;

  for (const u of list) {
    const { data: signed } = await supabaseAdmin.storage.from(u.bucket).createSignedUrl(u.name, 60);
    if (!signed?.signedUrl) continue;
    const bytes = await firstBytes(signed.signedUrl);
    if (!bytes) continue;
    checked += 1;

    const kind = kindOfBytes(bytes);
    const tooBig = (u.size ?? 0) > (MAX_BYTES[u.bucket] ?? Infinity);
    const bad = !kind || !(ALLOWED[u.bucket] ?? []).includes(kind) || tooBig;
    if (!bad) continue;

    removed += 1;
    await supabaseAdmin.storage.from(u.bucket).remove([u.name]);
    if (u.bucket === "avatars") {
      await supabaseAdmin.from("profiles").update({ avatar_url: null }).like("avatar_url", `%/avatars/${u.name}%`);
    } else {
      await supabaseAdmin.from("driver_documents").delete().eq("file_path", u.name);
      await supabaseAdmin.from("car_documents").delete().eq("file_path", u.name);
    }
    await recordError({
      source: "api",
      message: `Blocked a disguised or oversized upload in ${u.bucket} (said ${u.mime ?? "unknown"})`,
      path: `${u.bucket}/${u.name}`.slice(0, 200),
    });
  }

  return NextResponse.json({ ok: true, checked, removed });
}