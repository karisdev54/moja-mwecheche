export type FileKind = "jpeg" | "png" | "webp" | "pdf";

const at = (b: Uint8Array, i: number, s: string) => s.split("").every((c, k) => b[i + k] === c.charCodeAt(0));

export function kindOfBytes(b: Uint8Array): FileKind | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x89 && at(b, 1, "PNG") && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "png";
  if (at(b, 0, "RIFF") && at(b, 8, "WEBP")) return "webp";
  if (at(b, 0, "%PDF-")) return "pdf";
  return null;
}

// Returns a message when the file is not acceptable, or null when it is fine
export async function checkUpload(f: File, opts: { pdf: boolean; maxMb: number }): Promise<string | null> {
  if (f.size === 0) return "That file is empty.";
  if (f.size > opts.maxMb * 1024 * 1024) return `That file is too big. Use one under ${opts.maxMb} MB.`;
  const kind = kindOfBytes(new Uint8Array(await f.slice(0, 16).arrayBuffer()));
  if (!kind || (kind === "pdf" && !opts.pdf)) {
    return opts.pdf ? "Please choose a photo (JPG, PNG or WebP) or a PDF." : "Please choose a photo (JPG, PNG or WebP).";
  }
  return null;
}