// Local development PostgreSQL (real server binaries, no Docker needed). Not for production.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";

const url = new URL(/DATABASE_URL="([^"]+)"/.exec(readFileSync(".env", "utf8"))[1]);
const dir = ".data/pg";
const pg = new EmbeddedPostgres({
  databaseDir: dir, user: url.username, password: url.password, port: Number(url.port),
  persistent: true, initdbFlags: ["--encoding=UTF8", "--locale=C"],
});
const fresh = !existsSync(`${dir}/PG_VERSION`);
if (fresh) await pg.initialise();
await pg.start();
if (fresh) await pg.createDatabase(url.pathname.slice(1));
console.log(`PostgreSQL ready on port ${url.port}. Ctrl+C to stop.`);
const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 60_000);
