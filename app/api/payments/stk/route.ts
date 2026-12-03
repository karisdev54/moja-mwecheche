import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { stkPush } from "@/lib/daraja";
import { toMsisdn } from "@/lib/phone";
import { allow } from "@/lib/ratelimit";
import { isUuid, readJson } from "@/lib/safe-input";
import { markPaymentFailed } from "@/lib/payments";
import { logServerError, recordError } from "@/lib/logError";

type Body = { bookingId?: unknown; phone?: unknown };

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// Saves Safaricom's reference numbers on our payment row, trying twice
async function link(
  paymentId: string,
  checkoutId: string,
  merchantId: string | null,
) {
  for (let i = 0; i < 2; i++) {
    const { error } = await supabaseAdmin
      .from("payments")
      .update({
        checkout_request_id: checkoutId,
        merchant_request_id: merchantId,
      })
      .eq("id", paymentId);
    if (!error) return true;
  }
  return false;
}

export async function POST(req: Request) {
  // 1. Who is asking
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return fail("Please log in again.", 401);

  const { data: u } = await supabaseAdmin.auth.getUser(token);
  const user = u.user;
  if (!user) return fail("Please log in again.", 401);

  if (!(await allow(`stk:${user.id}`, 6, 3600))) {
    return fail(
      "Too many payment attempts. Please wait a while and try again.",
      429,
    );
  }

  // 2. What they sent
  const body = await readJson<Body>(req, 2000);
  if (
    !body ||
    !isUuid(body.bookingId) ||
    typeof body.phone !== "string" ||
    body.phone.length > 20
  ) {
    return fail("Invalid request.", 400);
  }
  const bookingId = body.bookingId;

  const msisdn = toMsisdn(body.phone.trim());
  if (!msisdn)
    return fail("Enter a valid Safaricom number, e.g. 0712345678.", 400);

  // Nobody can flood one booking, or one stranger's phone, with prompts
  if (!(await allow(`stk-booking:${bookingId}`, 5, 3600))) {
    return fail(
      "Too many attempts for this booking. Please wait a while and try again.",
      429,
    );
  }
  if (!(await allow(`stk-phone:${msisdn}`, 4, 3600))) {
    return fail(
      "Too many payment prompts were sent to that number. Please wait a while.",
      429,
    );
  }

  // 3. The settings this route needs
  const base = (process.env.APP_BASE_URL ?? "").replace(/\/$/, "");
  const secret = process.env.DARAJA_CALLBACK_SECRET ?? "";
  if (!base || !secret) {
    await recordError({
      source: "server",
      message:
        "Payments are not set up: APP_BASE_URL or DARAJA_CALLBACK_SECRET is missing",
      path: "payments/stk",
    });
    return fail(
      "Payments are not available right now. Please try again later.",
      503,
    );
  }

  // 4. The booking, as the database has it. The amount never comes from the browser.
  const [{ data: booking }, { data: prof }, { data: need }] = await Promise.all(
    [
      supabaseAdmin
        .from("bookings")
        .select("id,customer_id,price,status,paid")
        .eq("id", bookingId)
        .maybeSingle(),
      supabaseAdmin
        .from("profiles")
        .select("suspended,phone_verified_at")
        .eq("id", user.id)
        .maybeSingle(),
      supabaseAdmin.rpc("phone_verification_required"),
    ],
  );

  if (!booking || booking.customer_id !== user.id)
    return fail("Booking not found.", 404);
  if (prof?.suspended)
    return fail("Your account is suspended. Please contact support.", 403);
  if (need !== false && !prof?.phone_verified_at)
    return fail("Verify your phone number first.", 403);
  if (booking.paid) return fail("Already paid.", 409);
  if (booking.status !== "accepted")
    return fail("You can pay once a driver accepts.", 409);

  const amount = Math.round(Number(booking.price));
  if (!Number.isFinite(amount) || amount < 1 || amount > 250000) {
    return fail(
      "This booking does not have a valid price. Please contact support.",
      409,
    );
  }

  // 5. Stop double taps from sending two prompts
  const since = new Date(Date.now() - 90 * 1000).toISOString();
  const { data: pending } = await supabaseAdmin
    .from("payments")
    .select("id")
    .eq("booking_id", booking.id)
    .eq("status", "pending")
    .gte("created_at", since)
    .limit(1);
  if (pending && pending.length > 0)
    return fail("A payment prompt was just sent. Check your phone.", 409);

  // 6. Save our record BEFORE asking Safaricom, so money can never arrive without one
  const { data: row, error: insErr } = await supabaseAdmin
    .from("payments")
    .insert({
      booking_id: booking.id,
      customer_id: user.id,
      phone: msisdn,
      amount,
      checkout_request_id: `PENDING-${randomUUID()}`,
    })
    .select("id")
    .single();

  if (insErr || !row) {
    await logServerError(
      "payments/stk (save payment)",
      new Error(insErr?.message ?? "insert returned nothing"),
    );
    return fail("Could not start the payment. Please try again.", 500);
  }

  // 7. Ask Safaricom to send the prompt
  try {
    const r = await stkPush({
      phone: msisdn,
      amount,
      reference: `DRV${booking.id.slice(0, 8)}`,
      description: "Driver hire",
      callbackUrl: `${base}/api/payments/callback?secret=${secret}`,
    });

    const checkoutId = String(r.CheckoutRequestID ?? "");
    if (!checkoutId)
      throw new Error("Safaricom did not return a CheckoutRequestID");

    const linked = await link(
      row.id,
      checkoutId,
      r.MerchantRequestID ? String(r.MerchantRequestID) : null,
    );
    if (!linked) {
      // The customer will still get the prompt. Tell the owner, so the payment can be matched by hand.
      await recordError({
        source: "server",
        message: `URGENT: a prompt was sent but payment ${row.id} could not be linked to checkout ${checkoutId}`,
        path: "payments/stk",
      });
    }

    return NextResponse.json({
      ok: true,
      message: "Check your phone and enter your M-Pesa PIN.",
    });
  } catch (e) {
    try {
      await markPaymentFailed(row.id, "Could not reach M-Pesa");
    } catch {
      // the row stays pending and is cleaned up by the stuck-payment check
    }
    await logServerError("payments/stk", e);
    return fail("Could not start the payment. Please try again.", 502);
  }
}
