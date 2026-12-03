export async function onRequestError(
  err: unknown,
  request: { path: string; method: string }
) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
    if (process.env.NODE_ENV !== "production" && process.env.REPORT_DEV !== "true") return;
  try {
    const { logServerError } = await import("./lib/logError");
    await logServerError(`${request.method} ${request.path}`, err);
  } catch {
    // reporting must never make an error worse
  }
}