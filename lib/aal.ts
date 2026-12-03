// Reads the assurance level claim from an access token that has ALREADY been verified with getUser(token)
export function aalFromToken(token: string): string {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as { aal?: string };
    return payload.aal ?? "aal1";
  } catch {
    return "aal1";
  }
}