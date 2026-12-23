// Creates local development accounts. Refuses to run in production.
import { randomBytes } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import { db } from "../src/lib/server/db";
import { hashPassword } from "../src/lib/server/password";

if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed development accounts in production");

const accounts = [
  { email: "admin@veritas.test", name: "Asha Admin", role: "ADMIN" as const },
  { email: "reviewer@veritas.test", name: "Ravi Reviewer", role: "REVIEWER" as const },
  { email: "user@veritas.test", name: "Uma User", role: "USER" as const },
];
const password = process.env.SEED_PASSWORD ?? `Vx-${randomBytes(12).toString("base64url")}`;
const passwordHash = await hashPassword(password);
let created = 0;
for (const a of accounts) {
  if (await db.user.findUnique({ where: { email: a.email } })) continue;
  await db.user.create({ data: { ...a, passwordHash } });
  created++;
}
if (created) {
  await mkdir(".data", { recursive: true }); // absent on a fresh clone
  await appendFile(".data/dev-accounts.txt", `${accounts.map((a) => a.email).join(", ")}\npassword: ${password}\n`);
  console.log(`Created ${created} dev account(s). Credentials are in web/.data/dev-accounts.txt`);
} else console.log("Dev accounts already exist.");
await db.$disconnect();
