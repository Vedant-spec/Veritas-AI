import { fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { getObject } from "@/lib/server/storage";
import { canViewAnalysis, fileResponse } from "@/lib/server/services/access";

export const GET = route({}, async ({ params, user }) => {
  const a = await db.analysis.findUnique({ where: { id: params.id }, include: { reviewCase: true, frames: { where: { index: Number(params.n) || 0 } } } });
  if (!a || !canViewAnalysis(a, user) || !a.frames[0]) return fail(404, "Not found");
  return fileResponse(await getObject(a.frames[0].storageKey), "image/jpeg");
});
