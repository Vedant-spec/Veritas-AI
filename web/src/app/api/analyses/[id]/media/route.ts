import { fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { getObject } from "@/lib/server/storage";
import { canViewAnalysis, fileResponse } from "@/lib/server/services/access";

export const GET = route({}, async ({ params, user }) => {
  const a = await db.analysis.findUnique({ where: { id: params.id }, include: { media: true, reviewCase: true } });
  if (!a || !canViewAnalysis(a, user)) return fail(404, "Not found");
  if (a.media.purgedAt) return fail(410, "The file was deleted under the retention policy");
  return fileResponse(await getObject(a.media.storageKey), a.media.mime);
});
