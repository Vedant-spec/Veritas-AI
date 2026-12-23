import { fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { ownedAnalysis, removeAnalysis } from "@/lib/server/services/analyses";
import { audit } from "@/lib/server/audit";

export const GET = route({}, async ({ params, user }) => {
  const a = await ownedAnalysis(params.id, user.id);
  return { id: a.id, status: a.status, stage: a.stage, progress: a.progress, error: a.error };
});

export const PATCH = route({}, async ({ params, user }) => {
  await ownedAnalysis(params.id, user.id);
  const r = await db.analysis.updateMany({ where: { id: params.id, status: { in: ["QUEUED", "PROCESSING"] } }, data: { status: "CANCELLED", stage: "cancelled" } });
  if (!r.count) fail(409, "This analysis can no longer be cancelled");
  await audit({ actorId: user.id, action: "analysis.cancel", target: params.id });
});

export const DELETE = route({}, async ({ params, user }) => removeAnalysis(params.id, user.id));
