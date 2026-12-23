import { z } from "zod";
import { cookies } from "next/headers";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { consumeRecoveryCode, consumeToken, consumeTotp, findToken, MFA_COOKIE, signInAlert } from "@/lib/server/services/auth";
import { createSession } from "@/lib/server/session";
import { rateLimit } from "@/lib/server/ratelimit";
import { audit } from "@/lib/server/audit";

export const POST = route({ auth: "none", limit: [10, 300] }, async ({ req }) => {
  const { code } = await body(req, z.object({ code: z.string().trim().min(6).max(20) }));
  const jar = await cookies();
  const challenge = await findToken(jar.get(MFA_COOKIE)?.value ?? "", "MFA_CHALLENGE");
  if (!challenge || challenge.attempts >= 5) return fail(401, "Your sign-in expired. Start again.");
  if (!(await rateLimit(`mfa:${challenge.userId}`, 10, 900))) return fail(429, "Too many codes tried. Wait 15 minutes.");
  await db.authToken.update({ where: { id: challenge.id }, data: { attempts: { increment: 1 } } });
  const viaTotp = await consumeTotp(challenge.user, code);
  if (!viaTotp && !(await consumeRecoveryCode(challenge.userId, code))) return fail(401, "That code is not valid");
  await consumeToken(challenge.id);
  jar.delete(MFA_COOKIE);
  await createSession(challenge.userId, "WEB");
  signInAlert(challenge.user);
  await audit({ actorId: challenge.userId, action: "auth.login", target: challenge.userId, meta: { factor: viaTotp ? "totp" : "recovery" } });
});
