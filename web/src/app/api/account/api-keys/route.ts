import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";
import { createApiKey } from "@/lib/server/api-keys";
import { verifyPassword } from "@/lib/server/password";

export const POST = route({ limit: [5, 900] }, async ({ req, user }) => {
  const { name, password } = await body(req, z.object({ name: z.string().trim().min(1).max(60), password: z.string().max(200) }));
  if (!(await verifyPassword(user.passwordHash, password))) fail(403, "Password is incorrect");
  if ((await db.apiKey.count({ where: { userId: user.id, revokedAt: null } })) >= 5) fail(409, "Revoke a key before creating another");
  const key = await createApiKey(user.id, name);
  await audit({ actorId: user.id, action: "apikey.create", target: user.id, meta: { name } });
  return { key };
});

export const DELETE = route({}, async ({ req, user }) => {
  const { id } = await body(req, z.object({ id: z.string().max(40) }));
  await db.apiKey.updateMany({ where: { id, userId: user.id }, data: { revokedAt: new Date() } });
  await audit({ actorId: user.id, action: "apikey.revoke", target: id });
  return { ok: true };
});
