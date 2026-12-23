import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { revokeSessions } from "@/lib/server/session";
import { audit } from "@/lib/server/audit";

export const DELETE = route({}, async ({ req, user, sessionId }) => {
  const { id } = await body(req, z.object({ id: z.string().optional() }));
  if (id) await db.session.updateMany({ where: { id, userId: user.id }, data: { revokedAt: new Date() } });
  else await revokeSessions(user.id, sessionId);
  await audit({ actorId: user.id, action: "auth.session_revoked", target: id ?? "all-others" });
});
