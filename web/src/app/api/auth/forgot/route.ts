import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { issueToken } from "@/lib/server/services/auth";
import { sendMail } from "@/lib/server/mailer";
import { env } from "@/lib/server/env";
import { rateLimit } from "@/lib/server/ratelimit";
import { audit } from "@/lib/server/audit";

export const POST = route({ auth: "none", limit: [4, 900] }, async ({ req }) => {
  const { email } = await body(req, z.object({ email: z.email("Enter a valid email address").transform((v) => v.toLowerCase()) }));
  // Silently stop repeat mail to one address; the response stays identical.
  if (!(await rateLimit(`forgot:${email}`, 3, 3600))) return;
  const user = await db.user.findUnique({ where: { email } });
  if (user?.status === "ACTIVE") {
    const token = await issueToken(user.id, "PASSWORD_RESET", 30);
    // Token travels in the URL fragment so it never reaches server logs or Referer headers.
    await sendMail(email, "Reset your VERITAS AI password", `Reset link (valid 30 minutes, single use):\n${env().APP_URL}/reset-password#${token}`);
    await audit({ actorId: user.id, action: "auth.reset_requested", target: user.id });
  }
  // Identical response whether or not the account exists.
});
