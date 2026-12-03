export const RESPONSE_HOURS = 24; // what we promise on screen. Change it if you change how fast you reply.

export const CATEGORIES = [
  {
    v: "trip",
    label: "A problem with a trip",
    icon: "car",
    hint: "Something went wrong on or around a trip",
  },
  {
    v: "payment",
    label: "Payment or refund",
    icon: "wallet",
    hint: "A charge, a refund, or a payout question",
  },
  {
    v: "safety",
    label: "A safety concern",
    icon: "shield",
    hint: "Someone made you feel unsafe",
  },
  {
    v: "account",
    label: "My account or documents",
    icon: "user",
    hint: "Verification, vehicle, phone number or sign-in",
  },
  {
    v: "suggestion",
    label: "An idea or suggestion",
    icon: "bolt",
    hint: "Tell us how to make this better",
  },
  {
    v: "other",
    label: "Something else",
    icon: "help",
    hint: "Anything that does not fit above",
  },
] as const;

export type TicketRow = {
  id: string;
  ref: string;
  category: string;
  subject: string;
  status: string;
  waiting_on: string;
  user_unread?: boolean;
  last_activity_at: string;
  preview: string | null;
  user_name?: string | null;
  user_role?: string | null;
  avatar_url?: string | null;
};

export function ticketState(
  t: { status: string; waiting_on: string },
  admin: boolean,
) {
  if (t.status === "resolved") return { text: "Resolved", color: "#059669" };
  if (admin)
    return t.waiting_on === "admin"
      ? { text: "Needs reply", color: "#d97706" }
      : { text: "Waiting for user", color: "#6366f1" };
  return t.waiting_on === "admin"
    ? { text: "Waiting for us", color: "#d97706" }
    : { text: "We replied", color: "#4338ca" };
}

export const iconOf = (category: string) =>
  CATEGORIES.find((c) => c.v === category)?.icon ?? "flag";

export function ago(iso: string, now: number) {
  if (!now) return "";
  const s = Math.max(1, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString([], {
    day: "numeric",
    month: "short",
  });
}
