import { supabaseAdmin } from "@/lib/supabaseAdmin";

// A small backup counter, kept in memory, used only when the database check cannot run
const mem = new Map<string, { n: number; reset: number }>();

function memAllow(key: string, max: number, windowSeconds: number): boolean {
  const now = Date.now();
  if (mem.size > 500) {
    for (const [k, v] of mem) if (v.reset < now) mem.delete(k);
  }
  const cur = mem.get(key);
  if (!cur || cur.reset < now) {
    mem.set(key, { n: 1, reset: now + windowSeconds * 1000 });
    return true;
  }
  cur.n += 1;
  return cur.n <= max;
}

// True if this action is allowed.
// If the database check fails, a smaller in-memory limit applies, so a database hiccup never blocks a real payment
// but also never switches the limits off. Use failClosed for anything that costs money, such as text messages.
export async function allow(
  key: string,
  max: number,
  windowSeconds: number,
  opts: { failClosed?: boolean } = {}
): Promise<boolean> {
  try {
    const { data, error } = await supabaseAdmin.rpc("hit_rate_limit", {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (!error) return data === true;
    console.error("rate limit check failed:", error.message);
  } catch (e) {
    console.error("rate limit check threw:", e instanceof Error ? e.message : e);
  }
  if (opts.failClosed) return false;
  return memAllow(key, max, windowSeconds);
}