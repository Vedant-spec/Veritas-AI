import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (existsSync(".env")) {
  console.log(".env already exists; leaving it unchanged.");
  process.exit(0);
}
const hex = (n) => randomBytes(n).toString("hex");
writeFileSync(".env", `DATABASE_URL="postgresql://veritas:${hex(16)}@127.0.0.1:5433/veritas"
APP_URL="http://localhost:3000"
DATA_ENCRYPTION_KEY="${randomBytes(32).toString("base64")}"
AI_SERVICE_URL="http://127.0.0.1:8000"
AI_SERVICE_TOKEN="${hex(32)}"
STORAGE_DIR=".data/storage"
REQUIRE_STAFF_MFA="false"
`);
console.log("Wrote .env with freshly generated local secrets.");
