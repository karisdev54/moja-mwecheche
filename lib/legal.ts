// Bump this date and the version whenever the Terms or Privacy Policy change in a way that matters
export const TERMS_VERSION = "2026-12-3";

export const LEGAL = {
  brand: "KEY AND GO",
  entity: "[KEY AND GO LIMITED]",
  registration: "[Business registration number]",
  address: "[Registered address, Nairobi, Kenya]",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "[support email]",
  phone: process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? "[support phone]",
  odpc: "[ODPC registration number]",
  region: "[the country where your Supabase project runs]",
  updated: "3 December 2026",
};

export const missingLegalDetails = () =>
  Object.values(LEGAL).filter((v) => v.includes("[")).length;
