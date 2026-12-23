import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { randomToken, sha256 } from "@/lib/server/crypto";
import { audit } from "@/lib/server/audit";
import { ownedAnalysis } from "@/lib/server/services/analyses";

export const POST = route({ limit: [10, 600] }, async ({ req, params, user }) => {
  const a = await ownedAnalysis(params.id, user.id);
  if (a.status !== "COMPLETED") fail(409, "The analysis has not finished");
  const { days } = await body(req, z.object({ days: z.union([z.literal(1), z.literal(7), z.literal(30)]) }));
  const token = randomToken();
  await db.shareLink.create({ data: { analysisId: a.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + days * 86_400_000) } });
  await audit({ actorId: user.id, action: "analysis.share", target: a.id, meta: { days } });
  return { url: `${env().APP_URL}/shared/${token}` };
});

export const DELETE = route({}, async ({ req, params, user }) => {
  const a = await ownedAnalysis(params.id, user.id);
  const { id } = await body(req, z.object({ id: z.string().max(40) }));
  await db.shareLink.updateMany({ where: { id, analysisId: a.id }, data: { revokedAt: new Date() } });
  await audit({ actorId: user.id, action: "analysis.unshare", target: a.id });
  return { ok: true };
});
