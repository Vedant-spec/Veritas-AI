import { fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { getObject } from "@/lib/server/storage";
import { fileResponse } from "@/lib/server/services/access";
import { staffNeedsMfa } from "@/lib/server/session";

export const GET = route({}, async ({ params, user }) => {
  const s = await db.identitySession.findUnique({ where: { id: params.id }, include: { reviewCase: true } });
  const assigned = user.role === "REVIEWER" && !staffNeedsMfa(user) && s?.reviewCase?.assigneeId === user.id;
  // Biometric images: owner, or the assigned reviewer only (not merely any reviewer).
  if (!s || (s.userId !== user.id && !assigned)) return fail(404, "Not found");
  const key = params.which === "capture" ? s.captureKey : params.which === "turn" ? s.turnKey : s.referenceKey;
  return key ? fileResponse(await getObject(key), "image/jpeg") : fail(410, "Image no longer stored");
});
