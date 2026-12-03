import { createHash, timingSafeEqual } from "crypto";

// Hashing first means the comparison takes the same time whatever the lengths are
const digest = (s: string) => createHash("sha256").update(s, "utf8").digest();

export function safeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false; // two empty strings never match
  return timingSafeEqual(digest(a), digest(b));
}