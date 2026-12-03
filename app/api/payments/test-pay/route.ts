import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { markPaymentFailed, markPaymentSuccess } from "@/lib/payments";
import { allow } from "@/lib/ratelimit";
import { isUuid, readJson } from "@/lib/safe-input";
import { logServerError } from "@/lib/logError";

type Body = { bookingId?: unknown };

export async function POST(req: Request) {
  // Fails closed. It works only when you switch it on AND the Daraja setting says "sandbox".
  // An empty or misspelled DARAJA_ENV keeps it OFF, so a mistake can never give people free paid bookings.
  if (process.env.TEST_PAYMENTS !== "true" || process.env.DARAJA_ENV !== "sandbox") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  const { data: u } = await supabaseAdmin.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  if (!(await allow(`testpay:${u.user.id}`, 30, 3600))) {
    return NextResponse.json({ error: "Too many attempts. Please wait a while." }, { status: 429 });
  }

  const body = await readJson<Body>(req, 1000);
  if (!body || !isUuid(body.bookingId)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { data: booking } = await supabaseAdmin
    .from("bookings")
    .select("id,customer_id,price,status,paid")
    .eq("id", body.bookingId)
    .maybeSingle();

  if (!booking || booking.customer_id !== u.user.id) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }
  if (booking.paid) return NextResponse.json({ error: "Already paid." }, { status: 409 });
  if (booking.status !== "accepted") {
    return NextResponse.json({ error: "You can pay once a driver accepts." }, { status: 409 });
  }

  const { data: payment, error } = await supabaseAdmin
    .from("payments")
    .insert({
      booking_id: booking.id,
      customer_id: u.user.id,
      phone: "TEST",
      amount: Math.round(Number(booking.price)),
      checkout_request_id: `TEST-${randomUUID()}`,
    })
    .select("id,booking_id,amount")
    .single();

  if (error || !payment) {
    await logServerError("payments/test-pay (insert)", new Error(error?.message ?? "insert returned nothing"));
    return NextResponse.json({ error: "Could not record the test payment." }, { status: 500 });
  }

  // Each receipt must be unique, so every test payment gets its own
  const receipt = `TEST${randomUUID().slice(0, 8).toUpperCase()}`;
  const done = await markPaymentSuccess(payment, receipt, "Test payment, no money moved");
  if (!done) {
    await markPaymentFailed(payment.id, "Test payment could not be completed");
    return NextResponse.json({ error: "The payment row could not be completed." }, { status: 500 });
  }

  const { data: check } = await supabaseAdmin.from("bookings").select("paid").eq("id", booking.id).maybeSingle();
  if (!check?.paid) {
    await logServerError("payments/test-pay (not marked paid)", new Error(`Booking ${booking.id} was not marked paid`));
    return NextResponse.json(
      { error: "Payment saved but the booking was not marked paid. Check the Vercel logs." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}