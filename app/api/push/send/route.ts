import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeEqual } from "@/lib/safe";
import { isUuid, onlyPath, readJson } from "@/lib/safe-input";

type Body = {
  user_id?: unknown;
  id?: unknown;
  title?: unknown;
  body?: unknown;
  href?: unknown;
};

export async function POST(req: Request) {
  // Only our own database may call this
  const expected = (process.env.WEBHOOK_SECRET ?? "").trim();
  const sent = (req.headers.get("x-webhook-secret") ?? "").trim();
  if (!expected || !safeEqual(sent, expected))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!pub || !priv || !subject) {
    console.error("push: VAPID keys are not set");
    return NextResponse.json({ ok: true, skipped: "not configured" });
  }
  webpush.setVapidDetails(subject, pub, priv);

  const b = await readJson<Body>(req, 5000);
  if (
    !b ||
    !isUuid(b.user_id) ||
    typeof b.title !== "string" ||
    b.title.length === 0 ||
    b.title.length > 80
  ) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const payload = JSON.stringify({
    title: b.title,
    body: typeof b.body === "string" ? b.body.slice(0, 160) : "",
    href: onlyPath(b.href),
    tag: isUuid(b.id) ? b.id : undefined,
  });

  const { data: subs } = await supabaseAdmin
    .from("push_subscriptions")
    .select("id,endpoint,p256dh,auth_key")
    .eq("user_id", b.user_id);

  let delivered = 0;
  await Promise.all(
    (subs ?? []).map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth_key },
          },
          payload,
          { TTL: 3600, urgency: "high" },
        );
        delivered += 1;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) {
          await supabaseAdmin
            .from("push_subscriptions")
            .delete()
            .eq("id", s.id); // the phone no longer accepts alerts
        } else {
          console.error("push failed", code);
        }
      }
    }),
  );

  return NextResponse.json({ ok: true, delivered });
}
