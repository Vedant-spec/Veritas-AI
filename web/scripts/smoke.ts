// End-to-end checks against a running stack (web, worker, AI service, database). Development only.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { totpAt } from "../src/lib/totp";

const BASE = process.env.APP_URL!;
const seed = /password: (\S+)/.exec(readFileSync(".data/dev-accounts.txt", "utf8"))![1];
const run = Date.now();
let passed = 0;
const check = async (name: string, fn: () => Promise<void>) => { await fn(); passed++; console.log("  ok", name); };

function client(headers: Record<string, string> = {}) {
  const jar = new Map<string, string>();
  return async (path: string, init: { method?: string; json?: unknown; form?: FormData; headers?: Record<string, string>; raw?: boolean } = {}) => {
    const res = await fetch(BASE + path, {
      method: init.method ?? "GET", redirect: "manual",
      headers: { origin: BASE, cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), "x-forwarded-for": `10.0.${run % 250}.${jar.size}`, ...(init.json ? { "content-type": "application/json" } : {}), ...headers, ...init.headers },
      body: init.form ?? (init.json ? JSON.stringify(init.json) : undefined),
    });
    for (const c of res.headers.getSetCookie()) { const [k, v] = c.split(";")[0].split("="); v ? jar.set(k, v) : jar.delete(k); }
    const type = res.headers.get("content-type") ?? "";
    if (init.raw) return { status: res.status, headers: res.headers, data: null, text: "", bytes: Buffer.from(await res.arrayBuffer()) };
    return { status: res.status, headers: res.headers, data: type.includes("json") ? await res.json() : null, text: type.includes("json") ? "" : await res.text(), bytes: undefined as Buffer | undefined };
  };
}
type Client = ReturnType<typeof client>;
const login = async (email: string, password = seed) => { const c = client(); assert.equal((await c("/api/auth/login", { method: "POST", json: { email, password } })).status, 200); return c; };
const fileForm = (data: Buffer, extra: Record<string, string>) => { const f = new FormData(); f.set("file", new Blob([new Uint8Array(data)]), "sample.jpg"); for (const [k, v] of Object.entries(extra)) f.set(k, v); return f; };
const until = async (fn: () => Promise<boolean>) => { for (let i = 0; i < 360; i++) { if (await fn()) return; await new Promise((r) => setTimeout(r, 500)); } throw new Error("timed out"); };
const image = () => sharp({ create: { width: 320, height: 240, channels: 3, background: { r: (run % 255), g: 90, b: 140 } } }).jpeg().toBuffer();
const page = async (c: Client, path: string, expect: RegExp) => { const r = await c(path); assert.equal(r.status, 200, `${path} -> ${r.status}`); assert.match(r.text, expect, path); };

const email = `smoke-${run}@veritas.test`, password = "Lantern-Orbit-42x";
const anon = client(), user = client();
let analysisId = "", identityId = "";

await check("protected pages redirect and APIs reject anonymous users", async () => {
  assert.ok([307, 308].includes((await anon("/dashboard")).status));
  assert.equal((await anon("/api/analyses/x")).status, 401);
});
await check("security headers are set", async () => {
  const r = await anon("/login");
  assert.match(r.headers.get("content-security-policy") ?? "", /nonce-/);
  assert.equal(r.headers.get("x-frame-options"), "DENY");
});
await check("cross-origin mutations are blocked", async () => {
  assert.equal((await anon("/api/auth/login", { method: "POST", json: { email, password }, headers: { origin: "https://evil.example" } })).status, 403);
});
await check("registration validates input and signs in", async () => {
  assert.equal((await user("/api/auth/register", { method: "POST", json: { name: "Sam Smoke", email, password: "short", consent: true } })).status, 400);
  assert.equal((await user("/api/auth/register", { method: "POST", json: { name: "Sam Smoke", email, password, consent: true } })).status, 200);
});
await check("upload requires consent and rejects disguised files", async () => {
  assert.equal((await user("/api/analyses", { method: "POST", form: fileForm(await image(), { kind: "image" }) })).status, 400);
  assert.equal((await user("/api/analyses", { method: "POST", form: fileForm(Buffer.from("<html><script>1</script></html>"), { kind: "image", consent: "true" }) })).status, 415);
});
await check("image analysis completes end to end", async () => {
  const r = await user("/api/analyses", { method: "POST", form: fileForm(await image(), { kind: "image", consent: "true" }) });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  analysisId = r.data.id;
  await until(async () => (await user(`/api/analyses/${analysisId}`)).data.status === "COMPLETED");
});
await check("video analysis extracts real frames", async () => {
  const r = await user("/api/analyses", { method: "POST", form: fileForm(readFileSync("tests/fixtures/sample.mp4"), { kind: "video", consent: "true" }) });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  await until(async () => (await user(`/api/analyses/${r.data.id}`)).data.status === "COMPLETED");
  await page(user, `/analyses/${r.data.id}/evidence`, /Evidence Viewer/);
  assert.equal((await user(`/api/analyses/${r.data.id}/frames/0`)).headers.get("content-type"), "image/jpeg");
});
await check("every user screen renders", async () => {
  for (const [path, text] of [["/dashboard", /Welcome back/], ["/detect", /Detection Center/], ["/detect/image", /Image/], ["/detect/video", /Video/], ["/history", /sample\.jpg/],
    [`/analyses/${analysisId}`, /DEMO MODE|Research models/], [`/analyses/${analysisId}/report`, /SHA-256/], [`/analyses/${analysisId}/evidence`, /Evidence Viewer/], [`/analyses/${analysisId}/export`, /Report sections/],
    ["/identity", /Identity Verification/], ["/identity/new", /Consent/], ["/notifications", /Analysis complete/], ["/settings/profile", /User Profile/], ["/settings/security", /Active sessions/], ["/settings/privacy", /Retention/]] as const) await page(user, path, text);
});
await check("PDF report downloads", async () => {
  const r = await user(`/api/analyses/${analysisId}/report?sections=summary&sections=findings`);
  assert.equal(r.status, 200);
  assert.ok(r.text.startsWith("%PDF"));
});
await check("another account cannot read the analysis or its file", async () => {
  const other = await login("user@veritas.test");
  for (const p of ["", "/media", "/report"]) assert.equal((await other(`/api/analyses/${analysisId}${p}`)).status, 404, p);
  assert.equal((await other(`/api/analyses/${analysisId}`, { method: "DELETE" })).status, 404);
});
await check("normal users cannot use staff APIs", async () => {
  assert.equal((await user("/api/admin/settings", { method: "PUT", json: {} })).status, 403);
  assert.equal((await user("/api/review/x", { method: "POST", json: { action: "claim" } })).status, 403);
});
await check("identity flow ends in human review, never auto-verified", async () => {
  const made = await user("/api/identity", { method: "POST", json: { label: "Onboarding", purpose: "Smoke test check", agree: true } });
  identityId = made.data.id;
  assert.equal((await user(`/api/identity/${identityId}`, { method: "PUT", form: fileForm(await image(), { step: "reference" }) })).status, 409);
  for (const step of ["capture", "turn", "reference"]) assert.equal((await user(`/api/identity/${identityId}`, { method: "PUT", form: fileForm(await image(), { step }) })).status, 200);
  await until(async () => (await user(`/api/identity/${identityId}`)).data.status === "NEEDS_REVIEW");
  await page(user, `/identity/${identityId}/result`, /Head turn failed/); // flat test images contain no face
});
await check("reviewer claims, sees biometrics only after claiming, decides; user is told", async () => {
  const reviewer = await login("reviewer@veritas.test");
  await page(reviewer, "/review", /Reviewer Dashboard/);
  assert.equal((await reviewer(`/api/identity/${identityId}/image/capture`)).status, 404);
  // Find the case link for the identity check.
  const q = (await reviewer("/review")).text;
  const ids = [...q.matchAll(/href="\/review\/([a-z0-9]+)"/g)].map((m) => m[1]);
  let caseId = "";
  for (const id of ids.reverse()) if ((await reviewer(`/review/${id}`)).text.includes(identityId) || (await reviewer(`/review/${id}`)).text.includes("Onboarding")) { caseId = id; break; }
  assert.ok(caseId, "identity case in queue");
  assert.equal((await reviewer(`/api/review/${caseId}`, { method: "POST", json: { action: "claim" } })).status, 200);
  assert.equal((await reviewer(`/api/identity/${identityId}/image/capture`)).status, 200);
  await page(reviewer, `/review/${caseId}/decide`, /Manual Review/);
  assert.equal((await reviewer(`/api/review/${caseId}`, { method: "POST", json: { action: "decide", verdict: "NO_CONCERN", rationale: "too short" } })).status, 400);
  assert.equal((await reviewer(`/api/review/${caseId}`, { method: "POST", json: { action: "decide", verdict: "NO_CONCERN", rationale: "Faces compared by eye and judged consistent." } })).status, 200);
  await page(reviewer, "/review/history", /NO CONCERN/);
  assert.equal((await user(`/api/identity/${identityId}`)).data.status, "VERIFIED");
  assert.equal((await user(`/api/identity/${identityId}/image/capture`)).status, 410, "biometrics purged on acceptance");
});
await check("extension pairs with a single-use code and scans", async () => {
  const { data } = await user("/api/account/extension-code", { method: "POST" });
  const connect = () => anon("/api/extension/connect", { method: "POST", json: { code: data.code }, headers: { origin: "chrome-extension://test" } });
  const first = await connect();
  assert.equal(first.status, 200);
  assert.equal((await connect()).status, 401);
  const ext = client({ authorization: `Bearer ${first.data.token}` });
  const scan = await ext("/api/extension/scans", { method: "POST", form: fileForm(await image(), { consent: "true" }) });
  assert.equal(scan.status, 200, JSON.stringify(scan.data));
  await until(async () => (await ext(`/api/extension/scans/${scan.data.id}`)).data.status === "COMPLETED");
  assert.equal((await ext("/api/extension/scans")).data.scans.length, 1);
  assert.equal((await ext("/api/extension/me", { method: "DELETE" })).status, 200);
  assert.equal((await ext("/api/extension/me")).status, 401);
});
await check("admin screens render and the audit chain verifies", async () => {
  const admin = await login("admin@veritas.test");
  for (const [path, text] of [["/admin", /Operational health/], ["/admin/users", /User Management/], ["/admin/reviewers", /Reviewer Management/], ["/admin/audit", /Integrity check passed/], ["/admin/models", /veritas-demo|gend-pe-l/], ["/admin/settings", /System Settings/]] as const) await page(admin, path, text);
  assert.equal((await admin(`/api/analyses/${analysisId}/media`)).status, 404, "admins cannot open user media");
});
await check("health endpoint reports database and analysis service", async () => {
  assert.deepEqual((await anon("/api/health")).data, { database: "up", analysis: "up" });
});
await check("file origin is reported and a repeated file is recognised", async () => {
  const data = await image();
  const submit = async () => (await user("/api/analyses", { method: "POST", form: fileForm(data, { kind: "image", consent: "true" }) })).data.id as string;
  const second = await submit();
  await until(async () => (await user(`/api/analyses/${second}`)).data.status === "COMPLETED");
  await page(user, `/analyses/${second}`, /File origin/);
  await page(user, `/analyses/${second}`, /checked this exact file before/);
});
await check("share links are read-only and can be revoked", async () => {
  const made = await user(`/api/analyses/${analysisId}/share`, { method: "POST", json: { days: 1 } });
  const path = new URL(made.data.url).pathname;
  await page(anon, path, /Shared analysis result/);
  await page(user, `/analyses/${analysisId}`, /Link expiring/);
  const other = await login("user@veritas.test");
  assert.equal((await other(`/api/analyses/${analysisId}/share`, { method: "POST", json: { days: 1 } })).status, 404);
  const { db } = await import("@prisma/client").then((m) => ({ db: new m.PrismaClient() }));
  const link = await db.shareLink.findFirstOrThrow({ where: { analysisId } });
  assert.equal((await user(`/api/analyses/${analysisId}/share`, { method: "DELETE", json: { id: link.id } })).status, 200);
  assert.equal((await anon(path)).status, 404);
  await db.$disconnect();
});
await check("an exported PDF verifies and an altered one does not", async () => {
  const res = await user(`/api/analyses/${analysisId}/report`, { raw: true });
  const sum = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  const verify = async (b: Buffer) => (await anon("/api/verify-report", { method: "POST", json: { sha256: sum(b) } })).data.match;
  assert.equal(await verify(res.bytes!), true);
  assert.equal(await verify(Buffer.concat([res.bytes!, Buffer.from(" ")])), false);
});
await check("API keys work for submission and stop working when revoked", async () => {
  assert.equal((await user("/api/account/api-keys", { method: "POST", json: { name: "ci", password: "wrong-password" } })).status, 403);
  const { data } = await user("/api/account/api-keys", { method: "POST", json: { name: "ci", password } });
  const api = client({ authorization: `Bearer ${data.key}` });
  const sent = await api("/api/v1/analyses", { method: "POST", form: fileForm(await image(), { consent: "true" }) });
  assert.equal(sent.status, 200, JSON.stringify(sent.data));
  await until(async () => (await api(`/api/v1/analyses/${sent.data.id}`)).data.status === "COMPLETED");
  assert.equal((await anon("/api/v1/analyses/x")).status, 401);
  const page1 = await user("/settings/api");
  assert.match(page1.text, /API keys/);
  const { db } = await import("@prisma/client").then((m) => ({ db: new m.PrismaClient() }));
  const row = await db.apiKey.findFirstOrThrow({ where: { name: "ci" }, orderBy: { createdAt: "desc" } });
  await user("/api/account/api-keys", { method: "DELETE", json: { id: row.id } });
  await db.$disconnect();
  assert.equal((await api(`/api/v1/analyses/${sent.data.id}`)).status, 401);
});
await check("email confirmation link works once", async () => {
  const token = [...readFileSync(".data/outbox.log", "utf8").matchAll(/verify-email#(\S+)/g)].pop()![1];
  await user("/api/account/verify-email", { method: "POST" });
  const latest = [...readFileSync(".data/outbox.log", "utf8").matchAll(/verify-email#(\S+)/g)].pop()![1];
  assert.notEqual(latest, token);
  assert.equal((await anon("/api/auth/verify", { method: "POST", json: { token: latest } })).status, 200);
  assert.equal((await anon("/api/auth/verify", { method: "POST", json: { token: latest } })).status, 400);
  await page(user, "/settings/profile", /Confirmed/);
});
await check("MFA enrolment, challenge and replay protection", async () => {
  const start = await user("/api/account/mfa", { method: "POST", json: { action: "start", password } });
  const step = () => Math.floor(Date.now() / 30_000);
  const confirm = await user("/api/account/mfa", { method: "POST", json: { action: "confirm", code: totpAt(start.data.secret, step()) } });
  assert.equal(confirm.data.recoveryCodes.length, 8);
  const second = client();
  assert.equal((await second("/api/auth/login", { method: "POST", json: { email, password } })).data.mfaRequired, true);
  assert.equal((await second("/api/analyses/x")).status, 401, "password alone gives no session");
  assert.equal((await second("/api/auth/mfa", { method: "POST", json: { code: totpAt(start.data.secret, step()) } })).status, 401, "code already used");
  assert.equal((await second("/api/auth/mfa", { method: "POST", json: { code: confirm.data.recoveryCodes[0] } })).status, 200);
});
await check("signing in sends an alert to the account's address", async () => {
  const count = () => readFileSync(".data/outbox.log", "utf8").split(`To: user@veritas.test\nSubject: New sign-in`).length;
  const before = count();
  await login("user@veritas.test");
  await until(async () => count() === before + 1);
});
await check("password reset is single use and ends sessions", async () => {
  await anon("/api/auth/forgot", { method: "POST", json: { email } });
  const token = [...readFileSync(".data/outbox.log", "utf8").matchAll(/reset-password#(\S+)/g)].pop()![1];
  const reset = () => anon("/api/auth/reset", { method: "POST", json: { token, password: "Harbor-Violet-73q" } });
  assert.equal((await reset()).status, 200);
  assert.equal((await reset()).status, 400);
  assert.equal((await user("/api/analyses/x")).status, 401);
});
await check("account deletion removes data", async () => {
  const c = client();
  const mail = `gone-${run}@veritas.test`;
  await c("/api/auth/register", { method: "POST", json: { name: "Gone Soon", email: mail, password, consent: true } });
  assert.equal((await c("/api/account/delete", { method: "POST", json: { password } })).status, 200);
  assert.equal((await client()("/api/auth/login", { method: "POST", json: { email: mail, password } })).status, 401);
});
console.log(`\n${passed} end-to-end checks passed`);
