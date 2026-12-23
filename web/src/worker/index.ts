import { tick } from "../lib/server/services/jobs";
import { purgeExpired } from "../lib/server/services/media";

let running = true;
process.on("SIGINT", () => (running = false));
process.on("SIGTERM", () => (running = false));

let lastPurge = 0;
console.log("VERITAS worker started");
while (running) {
  try {
    if (Date.now() - lastPurge > 10 * 60_000) { lastPurge = Date.now(); await purgeExpired(); }
    if (!(await tick())) await new Promise((r) => setTimeout(r, 1000));
  } catch (e) {
    console.error("worker loop error", e);
    await new Promise((r) => setTimeout(r, 5000));
  }
}
process.exit(0);
