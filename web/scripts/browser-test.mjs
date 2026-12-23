// Drives the installed Chrome: accessibility on every screen, the camera flow with a still photo
// as a fake webcam, batch upload, report verification and the unpacked extension. Development only.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const BASE = "http://localhost:3000";
const password = /password: (\S+)/.exec(readFileSync(".data/dev-accounts.txt", "utf8"))[1];
const chrome = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await puppeteer.launch({
  executablePath: chrome, headless: true, pipe: true, enableExtensions: true,
  args: ["--use-fake-device-for-media-stream", "--enable-unsafe-extension-debugging", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${path.resolve(".data/face.y4m")}`],
});
const problems = [], violations = new Map(), consoleErrors = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function newPage(context) {
  const page = await context.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(`${page.url()} ${m.text()}`); });
  page.on("pageerror", (e) => consoleErrors.push(`${page.url()} ${e.message}`));
  return page;
}
async function audit(page, label) {
  await page.evaluate(axe);
  const found = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) })));
  for (const v of found) { const e = violations.get(v.id) ?? { ...v, screens: [] }; e.screens.push(label); violations.set(v.id, e); }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (wide > 1) problems.push(`${label}: page scrolls sideways by ${wide}px`);
}
async function visit(page, route, width) {
  if (width) await page.setViewport({ width, height: 812 });
  const res = await page.goto(BASE + route, { waitUntil: "networkidle0" });
  if (!res.ok()) problems.push(`${route}: HTTP ${res.status()}`);
}
const clickText = async (page, text) => { const el = await page.waitForSelector(`::-p-xpath(//button[normalize-space()="${text}"] | //a[normalize-space()="${text}"])`, { timeout: 20000, visible: true }); await el.click(); };
async function signIn(email) {
  const context = await browser.createBrowserContext();
  const page = await newPage(context);
  await visit(page, "/login");
  await page.type('input[name="email"]', email);
  await page.type('input[name="password"]', password);
  await Promise.all([page.waitForFunction(() => !location.pathname.startsWith("/login"), { timeout: 20000 }), page.keyboard.press("Enter")]);
  return { context, page };
}
const firstLink = (page, prefix) => page.evaluate((p) => [...document.querySelectorAll("a")].map((a) => a.getAttribute("href")).find((h) => h?.startsWith(p) && h.length > p.length + 10), prefix);
const results = [];
async function step(name, fn) { try { await fn(); results.push(`ok   ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message.split("\n")[0]}`); } }

const anon = await newPage(await browser.createBrowserContext());
await step("public screens", async () => { for (const r of ["/", "/login", "/register", "/forgot-password", "/reset-password", "/recovery", "/verify-report", "/verify-email"]) { await visit(anon, r); await audit(anon, r); } });

const { context, page: user } = await signIn("user@veritas.test");
let analysis;
await step("user screens (desktop)", async () => {
  for (const r of ["/dashboard", "/detect", "/detect/image", "/detect/video", "/history", "/identity", "/identity/new", "/notifications", "/settings/profile", "/settings/security", "/settings/privacy", "/settings/api", "/extension"]) { await visit(user, r); await audit(user, r); }
});
await step("batch upload of two images", async () => {
  await visit(user, "/detect/image");
  const input = await user.$('input[type="file"]');
  await input.uploadFile(path.resolve(".data/face.jpg"), path.resolve(".data/face.jpg"));
  await user.click('input[type="checkbox"]');
  await clickText(user, "Analyse");
  await user.waitForFunction(() => location.pathname === "/history", { timeout: 30000 });
  for (let i = 0; i < 40 && !analysis; i++) { // real models take a few seconds per image
    await sleep(3000);
    await visit(user, "/history");
    const link = await firstLink(user, "/analyses/");
    if (link && !link.endsWith("/progress")) analysis = link;
  }
  assert.ok(analysis);
});
await step("analysis screens", async () => {
  for (const r of [analysis, `${analysis}/report`, `${analysis}/evidence`, `${analysis}/export`]) { await visit(user, r); await audit(user, r); }
  await visit(user, analysis);
  assert.match(await user.content(), /Faces found|File origin/);
  await clickText(user, "Create link");
  await user.waitForSelector("code", { timeout: 15000 });
  const url = await user.$eval("code", (e) => e.textContent);
  await visit(anon, new URL(url).pathname); await audit(anon, "/shared/[token]");
});
await step("phone width", async () => { for (const r of ["/dashboard", "/history", analysis, "/settings/api", "/detect/image"]) { await visit(user, r, 375); await audit(user, `${r} @375`); } await user.setViewport({ width: 1280, height: 900 }); });
await step("account menu opens and closes with Escape", async () => {
  await visit(user, "/dashboard");
  await user.click('button[aria-label="Account menu"]'); await user.waitForSelector('a[href="/settings/profile"] svg');
  await audit(user, "account menu");
  await user.keyboard.press("Escape");
  await user.waitForFunction(() => document.querySelector('button[aria-label="Account menu"]').getAttribute("aria-expanded") === "false");
});
await step("report verifier accepts a downloaded PDF", async () => {
  const bytes = await user.evaluate(async (u) => [...new Uint8Array(await (await fetch(u)).arrayBuffer())], `/api${analysis}/report`);
  writeFileSync(".data/report.pdf", Buffer.from(bytes));
  await visit(anon, "/verify-report");
  await (await anon.$('input[type="file"]')).uploadFile(path.resolve(".data/report.pdf"));
  await anon.waitForSelector("::-p-text(Unaltered report)", { timeout: 15000 });
});
await step("camera flow with a still photo as webcam: face found, head-turn fails", async () => {
  await context.overridePermissions(BASE, ["camera"]);
  await visit(user, "/identity/new");
  await user.type('input[name="label"]', "Browser check");
  await user.type('textarea[name="purpose"], input[name="purpose"]', "Automated browser test");
  await user.click('input[type="checkbox"]');
  await user.click('form button:not([type="button"])');
  await user.waitForFunction(() => location.pathname.endsWith("/capture"), { timeout: 20000 });
  await audit(user, "/identity/[id]/capture");
  const shoot = async () => { await sleep(1500); await clickText(user, "Capture"); await clickText(user, "Use this photo"); };
  await clickText(user, "Start camera"); await shoot();
  await user.waitForSelector("::-p-text(Photo 2 of 2)"); await shoot();
  await user.waitForFunction(() => location.pathname.endsWith("/reference"), { timeout: 20000 });
  await audit(user, "/identity/[id]/reference");
  await (await user.$("#ref")).uploadFile(path.resolve(".data/face.jpg"));
  await clickText(user, "Submit for comparison");
  await user.waitForSelector("::-p-text(Faces in the live photo: 1)", { timeout: 40000 });
  await user.waitForSelector("::-p-text(Head-turn check failed)");
  await audit(user, "/identity/[id]/result");
});
await step("staff screens", async () => {
  const reviewer = (await signIn("reviewer@veritas.test")).page;
  for (const r of ["/review", "/review/history"]) { await visit(reviewer, r); await audit(reviewer, r); }
  await visit(reviewer, "/review");
  const one = await firstLink(reviewer, "/review/");
  if (one) for (const r of [one, `${one}/decide`]) { await visit(reviewer, r); await audit(reviewer, "/review/[id]"); }
  const admin = (await signIn("admin@veritas.test")).page;
  for (const r of ["/admin", "/admin/users", "/admin/reviewers", "/admin/audit", "/admin/models", "/admin/settings"]) { await visit(admin, r); await audit(admin, r); }
});
await step("extension: install, connect, scan, history, settings", async () => {
  const cdp = await browser.target().createCDPSession(); // works across Chrome versions, unlike the helper
  const { id } = await cdp.send("Extensions.loadUnpacked", { path: path.resolve("../extension/dist") });
  const popup = await newPage(browser.defaultBrowserContext());
  await popup.setViewport({ width: 400, height: 660 });
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await clickText(popup, "Get started");
  await popup.waitForSelector("#code");
  await audit(popup, "extension connect");
  await visit(user, "/settings/security");
  const code = await user.evaluate(async () => (await (await fetch("/api/account/extension-code", { method: "POST" })).json()).code);
  await popup.type("#code", code);
  await clickText(popup, "Connect account");
  await popup.waitForSelector("::-p-text(Quick scan)", { timeout: 15000 });
  await audit(popup, "extension home");
  const url = `data:image/jpeg;base64,${readFileSync(".data/face.jpg").toString("base64")}`;
  await popup.evaluate((u) => chrome.storage.session.set({ pending: { url: u, page: "test" } }), url);
  await popup.goto(`chrome-extension://${id}/popup.html#scan`); await popup.reload();
  await popup.waitForSelector("::-p-text(Selected image)");
  await audit(popup, "extension selected image");
  await clickText(popup, "Confirm and scan");
  await popup.waitForSelector("::-p-text(Quick result)", { timeout: 60000 });
  await audit(popup, "extension result");
  await clickText(popup, "History"); await popup.waitForSelector("::-p-text(Scan history)");
  await clickText(popup, "Settings"); await popup.waitForSelector("::-p-text(Settings and permissions)");
  await audit(popup, "extension settings");
  await clickText(popup, "Disconnect this extension");
  await popup.waitForSelector("::-p-text(Disconnected.)");
});

await browser.close();
console.log(results.join("\n"));
console.log("\nLayout/HTTP problems:", problems.length ? problems : "none");
console.log("Accessibility violations:", violations.size ? [...violations.values()].map((v) => ({ ...v, screens: [...new Set(v.screens)].slice(0, 6) })) : "none");
console.log("Console errors:", consoleErrors.length ? [...new Set(consoleErrors)].slice(0, 15) : "none");
process.exit(results.some((r) => r.startsWith("FAIL")) || problems.length || violations.size ? 1 : 0);
