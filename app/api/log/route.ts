import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { allow } from "@/lib/ratelimit";
import { recordError } from "@/lib/logError";

type Body = { message?: unknown; stack?: unknown; path?: unknown };
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : null);

export async function POST(req: Request) {
  // Anyone's browser can send this, so it is rate limited per address
  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (!(await allow(`log:${ip}`, 30, 600))) return NextResponse.json({ ok: true });

  const b = (await req.json().catch(() => ({}))) as Body;
  const message = str(b.message, 300);
  if (!message) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  let userId: string | null = null;
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (token) {
    const { data } = await supabaseAdmin.auth.getUser(token);
    userId = data.user?.id ?? null;
  }

  await recordError({
    source: "browser",
    message,
    stack: str(b.stack, 2000),
    path: str(b.path, 200),
    userId,
    agent: (req.headers.get("user-agent") ?? "").slice(0, 200),
  });
  return NextResponse.json({ ok: true });
}