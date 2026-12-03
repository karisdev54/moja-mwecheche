const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

// Reads a JSON body, but refuses anything bigger than maxBytes
export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 10_000): Promise<T | null> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return null;
  try {
    const text = await req.text();
    if (text.length > maxBytes) return null;
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as T) : null;
  } catch {
    return null;
  }
}

// Only ever a path inside this site. "//evil.com" and "/\evil.com" are refused.
export function onlyPath(v: unknown, fallback = "/dashboard"): string {
  if (typeof v !== "string" || v.length > 200) return fallback;
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\")) return fallback;
  if (/[\u0000-\u001f]/.test(v)) return fallback;
  return v;
}