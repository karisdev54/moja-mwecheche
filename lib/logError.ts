import { createHash } from "crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { allow } from "@/lib/ratelimit";
import { sendSms } from "@/lib/sms";

type Input = {
  source: "browser" | "server" | "api";
  message: string;
  stack?: string | null;
  path?: string | null;
  userId?: string | null;
  agent?: string | null;
};

// Records a problem, groups repeats, and texts the owner about a brand-new one. It never throws.
export async function recordError(i: Input): Promise<void> {
  try {
    const message = (i.message || "Unknown error").slice(0, 300);
    const stack = i.stack ? i.stack.slice(0, 2000) : null;
    const top = (stack ?? "").split("\n").slice(0, 2).join("|");
    const fingerprint = createHash("sha1").update(`${i.source}|${message}|${top}`).digest("hex");

    const { data: isNew, error } = await supabaseAdmin.rpc("log_error", {
      p_source: i.source,
      p_message: message,
      p_stack: stack,
      p_path: i.path ?? null,
      p_user: i.userId ?? null,
      p_agent: i.agent ?? null,
      p_fp: fingerprint,
    });
    if (error) {
      console.error("log_error failed:", error.message);
      return;
    }

    const phone = process.env.ADMIN_ALERT_PHONE;
        if (isNew === true && phone && (await allow("error-sms", 3, 3600, { failClosed: true }))){
            await sendSms(phone, `KEY AND GO problem (${i.source}): ${message.slice(0, 90)}`, { alert: false });
    }
  } catch (e) {
    console.error("recordError failed:", e instanceof Error ? e.message : e);
  }
}

export function logServerError(route: string, e: unknown) {
  const err = e instanceof Error ? e : new Error(String(e));
  return recordError({ source: "server", message: err.message, stack: err.stack, path: route });
}