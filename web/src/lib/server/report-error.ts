import "server-only";

// One structured line per failure for log collectors. With ERROR_WEBHOOK_URL set, the same
// record is also posted to an alerting endpoint. Request bodies and headers are never included.
export function reportError(error: unknown, context: Record<string, string> = {}) {
  const e = error instanceof Error ? error : new Error(String(error));
  const record = { level: "error", at: new Date().toISOString(), name: e.name, message: e.message.slice(0, 500), ...context };
  console.error(JSON.stringify(record), e.stack);
  const url = process.env.ERROR_WEBHOOK_URL;
  if (url) void fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(record), signal: AbortSignal.timeout(5000) }).catch(() => {});
}
