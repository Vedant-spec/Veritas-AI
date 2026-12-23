import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { consumeToken, findToken } from "@/lib/server/services/auth";
import { audit } from "@/lib/server/audit";

export const POST = route({ auth: "none", limit: [10, 900] }, async ({ req }) => {
  const { token } = await body(req, z.object({ token: z.string().min(20).max(100) }));
  const t = await findToken(token, "EMAIL_VERIFY");
  if (!t) return fail(400, "This confirmation link is invalid or has expired");
  await consumeToken(t.id);
  await db.user.update({ where: { id: t.userId }, data: { emailVerifiedAt: new Date() } });
  await audit({ actorId: t.userId, action: "auth.email_verified", target: t.userId });
  return { message: "Email confirmed." };
});
