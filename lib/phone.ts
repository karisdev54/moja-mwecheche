// Kenyan mobile numbers. Every way of typing the same number gives the same answer.
const MAX_INPUT = 30;

// Returns 2547XXXXXXXX or 2541XXXXXXXX, or null if it is not a Kenyan mobile number.
// Accepts: 0712345678, 712345678, +254712345678, 254 712 345 678, +254 0712 345 678, 00254712345678
export function toMsisdn(input: string | null | undefined): string | null {
  if (typeof input !== "string" || input.length === 0 || input.length > MAX_INPUT) return null;

  let d = input.replace(/\D/g, "");
  if (d.startsWith("00254")) d = d.slice(2); // the international prefix 00

  if (d.startsWith("254")) {
    d = d.slice(3);
    if (d.startsWith("0")) d = d.slice(1); // "+254 0712...": the extra zero people keep typing
  } else if (d.startsWith("0")) {
    d = d.slice(1);
  }

  // d is now the 9-digit number: 7XXXXXXXX or 1XXXXXXXX
  if (!/^[17]\d{8}$/.test(d)) return null;
  if (/^(\d)\1{7}$/.test(d.slice(1))) return null; // 700000000, 711111111 and similar made-up numbers

  return `254${d}`;
}

// 254712345678 -> 0712 345 678
export function toLocal(msisdn: string): string {
  return /^254[17]\d{8}$/.test(msisdn) ? `0${msisdn.slice(3, 6)} ${msisdn.slice(6, 9)} ${msisdn.slice(9)}` : msisdn;
}

// 254712345678 -> 2547*****678, for logs and error messages, so full numbers never end up there
export function maskMsisdn(msisdn: string | null | undefined): string {
  if (!msisdn || msisdn.length < 8) return "unknown";
  return `${msisdn.slice(0, 4)}${"*".repeat(msisdn.length - 7)}${msisdn.slice(-3)}`;
}