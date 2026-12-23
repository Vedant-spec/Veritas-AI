import { cookies } from "next/headers";
import { route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { SESSION_COOKIE } from "@/lib/server/session";
import { audit } from "@/lib/server/audit";

export const POST = route({}, async ({ user, sessionId }) => {
  await db.session.update({ where: { id: sessionId }, data: { revokedAt: new Date() } });
  (await cookies()).delete(SESSION_COOKIE);
  await audit({ actorId: user.id, action: "auth.logout", target: user.id });
});
