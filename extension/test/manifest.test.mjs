import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../dist/manifest.json", import.meta.url)));
const bundle = ["popup.js", "background.js"].map((f) => readFileSync(new URL(`../dist/${f}`, import.meta.url), "utf8")).join("\n");

test("requests minimal permissions", () => {
  assert.deepEqual(manifest.permissions, ["contextMenus", "storage"]);
  assert.equal(manifest.host_permissions.length, 1);
  assert.ok(!manifest.content_scripts, "no script runs on web pages");
});

test("bundle has no HTML injection sinks, eval or embedded secrets", () => {
  assert.ok(!/innerHTML|insertAdjacentHTML|\beval\(|new Function/.test(bundle));
  assert.ok(!/AI_SERVICE_TOKEN|DATA_ENCRYPTION_KEY|DATABASE_URL/.test(bundle));
});
