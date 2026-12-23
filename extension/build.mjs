import { build } from "esbuild";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const api = new URL(process.env.VERITAS_URL ?? "http://localhost:3000");
if (api.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(api.hostname)) throw new Error("VERITAS_URL must use https");

await mkdir("dist", { recursive: true });
await build({ entryPoints: ["src/background.ts", "src/popup.ts"], bundle: true, outdir: "dist", format: "esm", target: "chrome120", define: { __API__: JSON.stringify(api.origin) } });
await cp("src/popup.html", "dist/popup.html");
await cp("src/popup.css", "dist/popup.css");
const svg = await readFile("../web/public/icon.svg");
for (const size of [16, 48, 128]) await sharp(svg, { density: 300 }).resize(size, size).png().toFile(`dist/icon${size}.png`);
const icons = { 16: "icon16.png", 48: "icon48.png", 128: "icon128.png" };
await writeFile("dist/manifest.json", JSON.stringify({
  manifest_version: 3,
  name: "VERITAS AI",
  version: "0.1.0",
  description: "Check an image you choose for signs of manipulation. Nothing is scanned automatically.",
  minimum_chrome_version: "120",
  permissions: ["contextMenus", "storage"],
  host_permissions: [`${api.protocol}//${api.hostname}/*`],
  // Requested per site, only at the moment you confirm a scan of an image from that site.
  optional_host_permissions: ["https://*/*", "http://*/*"],
  background: { service_worker: "background.js", type: "module" },
  action: { default_popup: "popup.html", default_icon: icons },
  icons,
}, null, 2));
console.log(`Built extension/dist for ${api.origin}`);
