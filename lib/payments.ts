import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { recordError } from "@/lib/logError";

type PaymentRef = { id: string; booking_id: string; amount: number | string };

export type PaymentOutcome =
  | "paid"
  | "cancelled_refund_flagged"
  | "duplicate_refund_flagged"
  | "duplicate_manual"
  | "duplicate_receipt"
  | "no_booking"
  | "noop"
  | "error";

// These need a person to look at them
const ATTENTION: Partial<Record<PaymentOutcome, string>> = {
  duplicate_refund_flagged: "A customer paid twice for one booking. The extra payment is flagged for refund.",
  duplicate_manual: "A customer paid twice for one booking, and a refund was already open. Handle the extra payment by hand.",
  duplicate_receipt: "An M-Pesa receipt number was seen twice. The payment was left pending for review.",
  no_booking: "A payment succeeded but its booking no longer exists.",
};

// Completes a payment, its booking and any refund in one all-or-nothing step (see complete_payment in the database)
export async function completePayment(paymentId: string, receipt: string | null, description: string): Promise<PaymentOutcome> {
  try {
    const { data, error } = await supabaseAdmin.rpc("complete_payment", {
      p_payment: paymentId,
      p_receipt: receipt,
      p_desc: description,
    });
    if (error) {
      await recordError({
        source: "server",
        message: `URGENT: could not complete payment ${paymentId}: ${error.message}`,
        path: "lib/payments",
      });
      return "error";
    }
    const outcome = String(data) as PaymentOutcome;
    const note = ATTENTION[outcome];
    if (note) await recordError({ source: "server", message: `${note} (payment ${paymentId})`, path: "lib/payments" });
    return outcome;
  } catch (e) {
    await recordError({
      source: "server",
      message: `URGENT: completing payment ${paymentId} threw: ${e instanceof Error ? e.message : String(e)}`,
      path: "lib/payments",
    });
    return "error";
  }
}

// Returns true when the payment is now recorded as received
export async function markPaymentSuccess(
  payment: PaymentRef,
  receipt: string | null,
  description: string
): Promise<boolean> {
  const outcome = await completePayment(payment.id, receipt, description);

  if (outcome === "paid") {
    // The pricing trigger works out the commission and the driver's share. Make sure it really did.
    const { data: b } = await supabaseAdmin
      .from("bookings")
      .select("commission,driver_earnings")
      .eq("id", payment.booking_id)
      .maybeSingle();
    if (b && b.driver_earnings === null) {
      await recordError({
        source: "server",
        message: `Booking ${payment.booking_id} was paid but the driver's earnings were not calculated. Check the pricing trigger.`,
        path: "lib/payments",
      });
    }
  }

  return (
    outcome === "paid" ||
    outcome === "cancelled_refund_flagged" ||
    outcome === "duplicate_refund_flagged" ||
    outcome === "duplicate_manual"
  );
}

export async function markPaymentFailed(paymentId: string, description: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("payments")
    .update({ status: "failed", result_desc: description.slice(0, 300) })
    .eq("id", paymentId)
    .eq("status", "pending");
  if (error) {
    await recordError({
      source: "server",
      message: `Could not mark payment ${paymentId} as failed: ${error.message}`,
      path: "lib/payments",
    });
  }
}