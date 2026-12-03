import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { stkQuery } from "@/lib/daraja";
import { markPaymentFailed, markPaymentSuccess } from "@/lib/payments";
import { allow } from "@/lib/ratelimit";
import { isUuid, readJson } from "@/lib/safe-input";
import { logServerError } from "@/lib/logError";

type Body = { bookingId?: unknown };

function friendly(desc: string): string {
  const d = desc.toLowerCase();
  if (d.includes("cancel")) return "You cancelled the payment. Tap Pay to try again.";
  if (d.includes("insufficient")) return "Insufficient M-Pesa balance. Top up and try again.";
  if (d.includes("pin") || d.includes("wrong")) return "Wrong M-Pesa PIN. Tap Pay to try again.";
  if (d.includes("timeout") || d.includes("timed out") || d.includes("dnd")) {
    return "The prompt timed out. Tap Pay to try again.";
  }
  return "Payment did not go through. Tap Pay to try again.";
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  const { data: u } = await supabaseAdmin.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  const body = await readJson<Body>(req, 1000);
  if (!body || !isUuid(body.bookingId)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!(await allow(`verify:${u.user.id}`, 60, 600))) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const { data: payment } = await supabaseAdmin
    .from("payments")
    .select("id,booking_id,amount,status,checkout_request_id,customer_id,result_desc")
    .eq("booking_id", body.bookingId)
    .eq("customer_id", u.user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!payment) return NextResponse.json({ state: "none" });

  if (payment.status === "success") return NextResponse.json({ state: "success" });
  if (payment.status === "failed") {
    return NextResponse.json({ state: "failed", message: friendly(payment.result_desc ?? "") });
  }

  // The prompt is still being set up, so there is nothing to ask Safaricom about yet
  if (!payment.checkout_request_id || payment.checkout_request_id.startsWith("PENDING-")) {
    return NextResponse.json({ state: "pending" });
  }

  try {
    const result = await stkQuery(payment.checkout_request_id);

    if (result.state === "success") {
      await markPaymentSuccess(payment, null, result.description);
      return NextResponse.json({ state: "success" });
    }
    if (result.state === "failed") {
      await markPaymentFailed(payment.id, result.description);
      return NextResponse.json({ state: "failed", message: friendly(result.description) });
    }
    return NextResponse.json({ state: "pending" });
  } catch (e) {
    await logServerError("payments/verify", e);
    return NextResponse.json({ state: "pending" });
  }
}