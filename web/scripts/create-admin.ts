// Creates the first administrator on a deployed system (the seed script refuses to run there).
//   npm run admin:create -- you@example.com "Your Name"
import { randomBytes } from "node:crypto";
import { db } from "../src/lib/server/db";
import { hashPassword } from "../src/lib/server/password";

const [email, name] = [process.argv[2]?.toLowerCase(), process.argv[3]];
if (!email?.includes("@") || !name) throw new Error('Usage: npm run admin:create -- you@example.com "Your Name"');
if (await db.user.findUnique({ where: { email } })) throw new Error("That email already has an account");
const password = `Vx-${randomBytes(15).toString("base64url")}`;
await db.user.create({ data: { email, name, role: "ADMIN", passwordHash: await hashPassword(password) } });
console.log(`Administrator ${email} created.\nOne-time password (shown once, change it after signing in): ${password}`);
await db.$disconnect();
