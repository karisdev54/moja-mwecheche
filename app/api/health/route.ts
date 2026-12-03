import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(request: Request) {
  // Reading the request tells Next.js to answer fresh every time, never frozen at build time
  void request.headers.get("user-agent");

  const started = Date.now();
  const { error } = await supabaseAdmin.from("pricing").select("id").eq("id", 1).maybeSingle();
  if (error) {
    console.error("health check failed:", error.message);
    return NextResponse.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ ok: true, ms: Date.now() - started }, { headers: { "Cache-Control": "no-store" } });
}