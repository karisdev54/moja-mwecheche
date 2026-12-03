import "server-only";
import { createHmac, randomInt } from "crypto";

export const OTP_MINUTES = 10;
export const OTP_MAX_TRIES = 5;

export const makeCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

function secret(): string {
  const s = (process.env.OTP_SECRET ?? "").trim();
  if (s.length < 24) throw new Error("OTP_SECRET is missing or shorter than 24 characters");
  return s;
}

// The code is tied to one person and one number, so a code can never be reused for another
export const hashCode = (userId: string, phone: string, code: string) =>
  createHmac("sha256", secret()).update(`${userId}|${phone}|${code}`).digest("hex");

// The code is shown on screen ONLY when you switch it on AND texts go to the sandbox.
// Once AT_ENV is "production", this is always false, even if the switch is left on.
export const devCodesAllowed = () => process.env.PHONE_DEV_CODES === "true" && (process.env.AT_ENV ?? "").trim() !== "production";