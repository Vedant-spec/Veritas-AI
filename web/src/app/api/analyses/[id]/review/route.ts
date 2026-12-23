import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { openCase, ownedAnalysis } from "@/lib/server/services/analyses";
import { audit } from "@/lib/server/audit";

/** Request human review, or appeal a recorded decision (once). */
export const POST = route({ limit: [10, 3600] }, async ({ req, params, user }) => {
  const { note } = await body(req, z.object({ note: z.string().trim().min(10, "Add a short explanation (10+ characters)").max(1000) }));
  const a = await ownedAnalysis(params.id, user.id);
  if (a.status !== "COMPLETED") fail(409, "Analysis is not complete");
  const c = a.reviewCase;
  if (!c) await openCase({ analysisId: a.id }, `User request: ${note}`, 1);
  else if (c.status === "DECIDED" && !c.appealNote) await db.reviewCase.update({ where: { id: c.id }, data: { status: "APPEALED", appealNote: note, assigneeId: null, priority: 2 } });
  else fail(409, c.appealNote ? "This decision has already been appealed" : "A review is already in progress");
  await audit({ actorId: user.id, action: c ? "review.appeal" : "review.request", target: a.id });
});
