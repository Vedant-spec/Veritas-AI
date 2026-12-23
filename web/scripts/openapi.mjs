// Writes public/openapi.json. tests/openapi.test.ts fails if a route is missing from this table.
import { writeFileSync } from "node:fs";

const s = { type: "string" }, b = { type: "boolean" }, i = { type: "integer" };
const file = { type: "string", format: "binary" };
const pick = (...v) => ({ type: "string", enum: v });
// [method, path, auth, summary, body, "multipart"?]
export const routes = [
  ["post", "/auth/register", "none", "Create an account", { name: s, email: s, password: s, consent: b }],
  ["post", "/auth/login", "none", "Sign in", { email: s, password: s }],
  ["post", "/auth/mfa", "none", "Complete sign-in with a second factor", { code: s }],
  ["post", "/auth/logout", "session", "Sign out"],
  ["post", "/auth/forgot", "none", "Request a password reset link", { email: s }],
  ["post", "/auth/reset", "none", "Set a new password with a reset token", { token: s, password: s }],
  ["post", "/auth/recovery", "none", "Recover an account", { method: pick("recovery_code", "admin"), email: s, password: s, code: s }],
  ["post", "/auth/verify", "none", "Confirm an email address", { token: s }],
  ["patch", "/account/profile", "session", "Update profile and notification choices", { name: s, notifyScans: b, notifyReviews: b }],
  ["post", "/account/password", "session", "Change password", { current: s, password: s }],
  ["post", "/account/mfa", "session", "Set up or remove MFA", { action: s, password: s, code: s }],
  ["delete", "/account/sessions", "session", "Sign out other sessions", { id: s }],
  ["post", "/account/extension-code", "session", "Create a one-time extension connect code"],
  ["post", "/account/verify-email", "session", "Resend the confirmation link"],
  ["post", "/account/api-keys", "session", "Create an API key", { name: s, password: s }],
  ["delete", "/account/api-keys", "session", "Revoke an API key", { id: s }],
  ["get", "/account/export", "session", "Download your data"],
  ["post", "/account/delete", "session", "Delete your account", { password: s }],
  ["post", "/notifications", "session", "Mark notifications as read"],
  ["post", "/analyses", "session", "Upload a file for analysis", { file, kind: pick("image", "video"), consent: s, purpose: s }, "multipart"],
  ["get", "/analyses/{id}", "session", "Status of an analysis"],
  ["patch", "/analyses/{id}", "session", "Cancel or retry an analysis", { action: s }],
  ["delete", "/analyses/{id}", "session", "Delete an analysis and its file"],
  ["get", "/analyses/{id}/media", "session", "The uploaded file"],
  ["get", "/analyses/{id}/frames/{n}", "session", "One sampled video frame"],
  ["get", "/analyses/{id}/report", "session", "PDF report"],
  ["post", "/analyses/{id}/review", "session", "Ask for human review", { note: s }],
  ["post", "/analyses/{id}/share", "session", "Create a read-only link", { days: { type: "integer", enum: [1, 7, 30] } }],
  ["delete", "/analyses/{id}/share", "session", "Revoke a read-only link", { id: s }],
  ["post", "/identity", "session", "Start an identity check with consent", { label: s, purpose: s, agree: b }],
  ["get", "/identity/{id}", "session", "Status of an identity check"],
  ["put", "/identity/{id}", "session", "Upload the next photo", { file, step: pick("capture", "turn", "reference") }, "multipart"],
  ["delete", "/identity/{id}", "session", "Withdraw consent and delete images"],
  ["get", "/identity/{id}/image/{which}", "session", "A stored identity image"],
  ["post", "/review/{id}", "session", "Claim or decide a case (reviewer)", { action: pick("claim", "decide"), verdict: s, rationale: s }],
  ["post", "/admin/users", "session", "Create a staff account (admin)", { name: s, email: s, role: s, password: s }],
  ["patch", "/admin/users/{id}", "session", "Change role or status (admin)", { role: s, status: s, resetMfa: b }],
  ["put", "/admin/settings", "session", "Change system settings (admin)", { reviewThreshold: i, highThreshold: i, retentionDays: i, identityRetentionDays: i, maxImageMb: i, maxVideoMb: i }],
  ["post", "/extension/connect", "none", "Exchange a connect code for a token", { code: s }],
  ["get", "/extension/me", "extensionToken", "Connected account"],
  ["delete", "/extension/me", "extensionToken", "Disconnect"],
  ["get", "/extension/scans", "extensionToken", "Recent extension scans"],
  ["post", "/extension/scans", "extensionToken", "Scan an image", { file, consent: s }, "multipart"],
  ["get", "/extension/scans/{id}", "extensionToken", "One extension scan"],
  ["post", "/v1/analyses", "apiKey", "Submit an image or video", { file, consent: s, purpose: s }, "multipart"],
  ["get", "/v1/analyses/{id}", "apiKey", "Result of a submission"],
  ["post", "/verify-report", "none", "Check a report fingerprint", { sha256: s }],
  ["get", "/health", "none", "Service health"],
];

const paths = {};
for (const [method, path, auth, summary, body, kind] of routes) {
  const parameters = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: s }));
  (paths[`/api${path}`] ??= {})[method] = {
    summary,
    tags: [path.split("/")[1]],
    security: auth === "none" ? [] : [{ [auth]: [] }],
    ...(parameters.length && { parameters }),
    ...(body && { requestBody: { content: { [kind ? "multipart/form-data" : "application/json"]: { schema: { type: "object", properties: body } } } } }),
    responses: { 200: { description: "Success" }, ...(auth !== "none" && { 401: { description: "Not authenticated" } }), 400: { description: "Invalid input" }, 429: { description: "Rate limited" } },
  };
}
writeFileSync(new URL("../public/openapi.json", import.meta.url), JSON.stringify({
  openapi: "3.1.0",
  info: { title: "VERITAS AI API", version: "0.2.0", description: "Browser (session cookie) requests that change data must send a matching Origin header. Scores are DEMO MODE until a detection model is installed." },
  components: { securitySchemes: { session: { type: "apiKey", in: "cookie", name: "veritas_session" }, extensionToken: { type: "http", scheme: "bearer" }, apiKey: { type: "http", scheme: "bearer" } } },
  paths,
}, null, 2) + "\n");
