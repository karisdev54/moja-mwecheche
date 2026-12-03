export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://moja-mwecheche.vercel.app").replace(/\/$/, "");
export const BRAND = "KEY AND GO";
export const TAGLINE = "Hire a trusted driver in Nairobi";
export const DESCRIPTION =
  "Hire a verified driver in Nairobi for airport transfers, weddings, business trips and errands. Book now or later, and pay with M-Pesa.";
export const ALLOW_INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
// Accepts 0712345678, 712345678, +254 712 345 678, 2540712345678 and 00254712345678
function normalizeWhatsapp(raw: string | undefined): string {
  let d = (raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("2540")) d = "254" + d.slice(4);
  else if (d.startsWith("0") && d.length === 10) d = "254" + d.slice(1);
  else if ((d.startsWith("7") || d.startsWith("1")) && d.length === 9) d = "254" + d;
  return d.length >= 11 && d.length <= 15 ? d : "";
}

export const WHATSAPP = normalizeWhatsapp(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);

export const whatsappLink = (text = "Hello KEY AND GO, I need some help.") =>
  WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}` : null;