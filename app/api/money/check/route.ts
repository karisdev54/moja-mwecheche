import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeEqual } from "@/lib/safe";
import { logServerError, recordError } from "@/lib/logError";

// Each suite is a function in the database that stops with a clear message when a rule is broken
const SUITES = [
  { fn: "run_money_tests", label: "money rules" },
  { fn: "run_guard_tests", label: "booking protections" },
  { fn: "run_trust_tests", label: "arrival and no-show rules" },
] as const;

type Outcome = { suite: string; ok: boolean; installed: boolean };

async function runSuite(fn: string, label: string): Promise<Outcome> {
  try {
    const { error } = await supabaseAdmin.rpc(fn);
    if (!error) return { suite: label, ok: true, installed: true };

    // A check that was never installed is a to-do, not an emergency
    const missing =
      /does not exist|could not find the function|schema cache/i.test(
        error.message,
      );
    await recordError({
      source: "server",
      message: missing
        ? `The "${label}" check is not installed yet. Run its SQL in Supabase.`
        : `URGENT: the "${label}" check failed: ${error.message}`,
      path: "money/check",
    });
    return { suite: label, ok: false, installed: !missing };
  } catch (e) {
    await logServerError("money/check", e);
    return { suite: label, ok: false, installed: true };
  }
}

export async function POST(req: Request) {
  const expected = (process.env.WEBHOOK_SECRET ?? "").trim();
  const sent = (req.headers.get("x-webhook-secret") ?? "").trim();
  if (!expected || !safeEqual(sent, expected))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // 1. The rules, settings and protections: run side by side, and one failing never stops the others
  const outcomes = await Promise.all(
    SUITES.map((s) => runSuite(s.fn, s.label)),
  );

  // 2. The real data: does anything look impossible?
  const { data, error } = await supabaseAdmin.rpc("money_check_summary");
  if (error) {
    await recordError({
      source: "server",
      message: `The money check could not read the data: ${error.message}`,
      path: "money/check",
    });
    return NextResponse.json({ ok: false, suites: outcomes }, { status: 500 });
  }

  const rows = (data ?? []) as { kind: string; n: number | string }[];
  if (rows.length > 0) {
    const kinds = rows
      .map((r) => r.kind)
      .sort()
      .join(", ");
    await recordError({
      source: "server",
      message: `Money check found problems (${kinds}). Open Admin, Money check.`,
      path: "money/check",
    });
  }

  return NextResponse.json({
    ok: true,
    testsPassed: outcomes.every((o) => o.ok),
    suites: outcomes,
    problems: rows.length,
  });
}
