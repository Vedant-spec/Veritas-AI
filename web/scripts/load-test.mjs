// Short local load check: relative numbers for this machine, not a capacity claim.
import autocannon from "autocannon";
import { readFileSync } from "node:fs";

const BASE = "http://localhost:3000";
const password = /password: (\S+)/.exec(readFileSync(".data/dev-accounts.txt", "utf8"))[1];
const login = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { origin: BASE, "content-type": "application/json" }, body: JSON.stringify({ email: "user@veritas.test", password }) });
const cookie = login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
for (const [name, url, headers] of [["sign-in page", "/login", {}], ["health", "/api/health", {}], ["dashboard (signed in)", "/dashboard", { cookie }], ["history (signed in)", "/history", { cookie }]]) {
  const r = await autocannon({ url: BASE + url, headers, connections: 25, duration: 10 });
  console.log(`${name.padEnd(24)} ${Math.round(r.requests.average)} req/s  p50 ${r.latency.p50} ms  p99 ${r.latency.p99} ms  errors ${r.errors}  non-2xx ${r.non2xx}`);
}
