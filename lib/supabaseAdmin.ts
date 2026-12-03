import "server-only";
import { createClient } from "@supabase/supabase-js";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

if (!url || !key) {
  throw new Error("The admin database connection needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to be set");
}

// Catches the commonest mistake: the public key pasted where the secret key belongs
function roleOf(k: string): string | null {
  if (k.startsWith("sb_secret_")) return "service_role";
  if (k.startsWith("sb_publishable_")) return "anon";
  try {
    const p = JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString("utf8")) as { role?: unknown };
    return typeof p.role === "string" ? p.role : null;
  } catch {
    return null;
  }
}
const role = roleOf(key);
if (role && role !== "service_role") {
  throw new Error(`SUPABASE_SERVICE_ROLE_KEY holds a "${role}" key. It must be the secret service key.`);
}

// A hung database call must never keep a payment route waiting until the platform cuts it off
const timed: typeof fetch = (input, init) => {
  const limit = AbortSignal.timeout(20_000);
  const signal = init?.signal ? AbortSignal.any([init.signal, limit]) : limit;
  return fetch(input, { ...init, signal });
};

export const supabaseAdmin = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: timed, headers: { "x-client-info": "keyandgo-server" } },
});