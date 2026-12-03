import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { sendSms } from "@/lib/sms";
import { safeEqual } from "@/lib/safe";
import { isUuid, readJson } from "@/lib/safe-input";
import { logServerError } from "@/lib/logError";

type Row = {
  id: string;
  customer_id: string;
  driver_id: string | null;
  status: string;
  paid: boolean;
  task_type: string;
  scheduled_at: string;
  price: number;
  pickup_lat: number;
  pickup_lng: number;
  widened_at: string | null;
  refund_status: string;
  driver_earnings: number | null;
  vehicle: string;
  timing: string;
};
type Hook = {
  type: "INSERT" | "UPDATE" | "DELETE";
  record: Row | null;
  old_record: Row | null;
};
type Person = {
  id: string;
  full_name: string | null;
  phone: string | null;
  car_plate: string | null;
};
type Driver = { driver_id: string; phone: string };

const MAX_TEXTS = 25; // the most texts one event may send, so a busy area cannot run up a bill

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-KE", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  });

const kes = (n: number | string) =>
  `KES ${Math.round(Number(n)).toLocaleString("en-KE")}`;

const plateText = (p: string | null | undefined) => {
  if (!p) return "";
  const m = p.match(/^([A-Z]{3,4})(\d{3})([A-Z]?)$/);
  return m ? `${m[1]} ${m[2]}${m[3]}` : p;
};

// Names go into text messages, so strip links and odd characters first
const safeName = (s: string | null | undefined) =>
  (s ?? "")
    .replace(/https?:\/\/\S+|www\.\S+/gi, "")
    .replace(/[^\p{L}\p{N} .,'-]/gu, "")
    .trim()
    .slice(0, 40);

// Only drivers whose phone number has been confirmed with a code are ever texted
async function verifiedOnly(list: Driver[]): Promise<Driver[]> {
  const { data: needed } = await supabaseAdmin.rpc(
    "phone_verification_required",
  );
  if (needed === false) return list.slice(0, 200);
  const capped = list.slice(0, 200);
  if (capped.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .in(
      "id",
      capped.map((d) => d.driver_id),
    )
    .not("phone_verified_at", "is", null);
  if (error) {
    console.error(
      "notify/booking: could not check phone verification:",
      error.message,
    );
    return []; // never text unverified numbers just because the check failed
  }
  const ok = new Set(((data ?? []) as { id: string }[]).map((x) => x.id));
  return capped.filter((d) => ok.has(d.driver_id));
}

function validRow(r: unknown): r is Row {
  if (!r || typeof r !== "object") return false;
  const x = r as Record<string, unknown>;
  return (
    isUuid(x.id) &&
    isUuid(x.customer_id) &&
    (x.driver_id === null ||
      x.driver_id === undefined ||
      isUuid(x.driver_id)) &&
    typeof x.status === "string" &&
    typeof x.task_type === "string" &&
    typeof x.scheduled_at === "string" &&
    Number.isFinite(Number(x.price)) &&
    Number.isFinite(Number(x.pickup_lat)) &&
    Number.isFinite(Number(x.pickup_lng))
  );
}

export async function POST(req: Request) {
  const expected = (process.env.WEBHOOK_SECRET ?? "").trim();
  const sent = (req.headers.get("x-webhook-secret") ?? "").trim();

  if (!expected) {
    console.error(
      "notify/booking: WEBHOOK_SECRET is not set in this deployment",
    );
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!safeEqual(sent, expected)) {
    // Lengths only, so the secret itself never reaches the logs
    console.error(
      `notify/booking: secret mismatch (sent ${sent ? sent.length + " chars" : "nothing"}, expected ${expected.length} chars)`,
    );
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const hook = await readJson<Partial<Hook>>(req, 50_000);
  if (
    !hook ||
    (hook.type !== "INSERT" && hook.type !== "UPDATE" && hook.type !== "DELETE")
  ) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const base = (process.env.APP_BASE_URL ?? "").replace(/\/$/, "");
    const openApp = base
      ? `Open the app to accept: ${base}`
      : "Open the app to accept.";

    // A new request: text the right drivers
    if (hook.type === "INSERT") {
      const r = hook.record;
      if (!validRow(r))
        return NextResponse.json(
          { error: "Invalid request." },
          { status: 400 },
        );
      if (r.status !== "requested") return NextResponse.json({ ok: true });

      const later = r.timing === "later";
      const { data } = await supabaseAdmin.rpc(
        later ? "verified_driver_phones_near" : "online_driver_phones_near",
        {
          p_lat: r.pickup_lat,
          p_lng: r.pickup_lng,
          p_vehicle: r.vehicle,
        },
      );
      const all = await verifiedOnly((data ?? []) as Driver[]);
      const drivers = all.slice(0, MAX_TEXTS);
      const when = formatWhen(r.scheduled_at);

      const results = await Promise.allSettled(
        drivers.map((d) =>
          sendSms(
            d.phone,
            later
              ? `New booking for ${when}: ${r.task_type}, ${kes(r.price)}. Open the app, Later tab, to accept${base ? `: ${base}` : "."}`
              : `New ${r.task_type} request near you right now, ${kes(r.price)}. ${openApp}`,
          ),
        ),
      );
      const failed = results.filter((x) => x.status === "rejected").length;
      if (failed > 0)
        console.error(
          `notify/booking: ${failed} of ${drivers.length} texts failed`,
        );
      if (all.length > MAX_TEXTS)
        console.error(
          `notify/booking: ${all.length} drivers matched, texted the first ${MAX_TEXTS}`,
        );
      return NextResponse.json({ ok: true, notified: drivers.length - failed });
    }

    if (
      hook.type !== "UPDATE" ||
      !validRow(hook.record) ||
      !validRow(hook.old_record)
    ) {
      return NextResponse.json({ ok: true });
    }
    const n = hook.record;
    const o = hook.old_record;

    const ids = [n.customer_id, n.driver_id].filter((x): x is string => !!x);
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id,full_name,phone,car_plate")
      .in("id", ids);
    const people = new Map<string, Person>(
      ((data ?? []) as Person[]).map((p) => [p.id, p]),
    );
    const customer = people.get(n.customer_id);
    const driver = n.driver_id ? people.get(n.driver_id) : undefined;
    const when = formatWhen(n.scheduled_at);

    const jobs: Promise<void>[] = [];

    if (o.status === "requested" && n.status === "accepted") {
      const car =
        n.vehicle === "driver_car" && driver?.car_plate
          ? ` Car: ${plateText(driver.car_plate)}.`
          : "";
      jobs.push(
        sendSms(
          customer?.phone,
          `Your ${n.task_type} booking for ${when} was accepted by ${safeName(driver?.full_name) || "a driver"} (${driver?.phone ?? ""}).${car} Open the app to pay ${kes(n.price)}.`,
        ),
      );
    }

    if (!o.paid && n.paid) {
      jobs.push(
        sendSms(
          customer?.phone,
          `Payment of ${kes(n.price)} received. Your driver is confirmed for ${when}.`,
        ),
      );
      jobs.push(
        sendSms(
          driver?.phone,
          `Booking paid: ${n.task_type} on ${when}. You can start the job.`,
        ),
      );
    }

    if (o.status !== "completed" && n.status === "completed") {
      jobs.push(
        sendSms(
          customer?.phone,
          `Thank you for choosing KEY AND GO! Your ${n.task_type} job is complete. Please rate your driver in the app.`,
        ),
      );
      jobs.push(
        sendSms(
          driver?.phone,
          `Well done! Your ${n.task_type} job is complete. You earned ${kes(n.driver_earnings ?? 0)}. Thank you for driving with KEY AND GO.`,
        ),
      );
    }

    if (o.status !== "cancelled" && n.status === "cancelled" && n.driver_id) {
      jobs.push(
        sendSms(
          driver?.phone,
          `The ${n.task_type} booking for ${when} was cancelled by the customer.`,
        ),
      );
    }

    // Request widened to 25 km: tell the customer and text verified drivers in the new ring
    if (!o.widened_at && n.widened_at && n.status === "requested") {
      jobs.push(
        sendSms(
          customer?.phone,
          `Still looking for a driver for your ${n.task_type} booking. We widened the search to 25 km.`,
        ),
      );
      const { data: ring } = await supabaseAdmin.rpc(
        "online_driver_phones_ring",
        {
          p_lat: n.pickup_lat,
          p_lng: n.pickup_lng,
          p_from_km: 10,
          p_to_km: 25,
          p_vehicle: n.vehicle,
        },
      );
      for (const d of (await verifiedOnly((ring ?? []) as Driver[])).slice(
        0,
        MAX_TEXTS,
      )) {
        jobs.push(
          sendSms(
            d.phone,
            `New ${n.task_type} request for ${when}, ${kes(n.price)}. ${openApp}`,
          ),
        );
      }
    }

    // Nobody accepted in time
    if (o.status === "requested" && n.status === "expired") {
      jobs.push(
        sendSms(
          customer?.phone,
          `Sorry, no driver accepted your ${n.task_type} request. Open the app to request again.`,
        ),
      );
    }

    // Refunds
    if (o.refund_status !== "needed" && n.refund_status === "needed") {
      jobs.push(
        sendSms(
          customer?.phone,
          `Your booking was cancelled. We received your refund request and will send it to your M-Pesa.`,
        ),
      );
    }
    if (o.refund_status !== "refunded" && n.refund_status === "refunded") {
      jobs.push(
        sendSms(
          customer?.phone,
          `Your refund has been sent to your M-Pesa. Thank you for your patience.`,
        ),
      );
    }

    // One failed text must not stop the others
    const results = await Promise.allSettled(jobs);
    const failed = results.filter((x) => x.status === "rejected").length;
    if (failed > 0)
      console.error(`notify/booking: ${failed} of ${jobs.length} texts failed`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    await logServerError("notify/booking", e);
    return NextResponse.json(
      { error: "Could not process this." },
      { status: 500 },
    );
  }
}
