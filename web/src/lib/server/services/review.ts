import "server-only";
import type { Verdict } from "@prisma/client";
import { db } from "../db";
import { fail } from "../api";
import { audit } from "../audit";
import { notify } from "../notify";
import { purgeBiometrics } from "./media";

const include = {
  analysis: { include: { media: true, model: true, frames: { orderBy: { index: "asc" as const } }, user: { select: { id: true, name: true, email: true } } } },
  identity: { include: { consent: true, user: { select: { id: true, name: true, email: true } } } },
  assignee: { select: { id: true, name: true } },
  decisions: { orderBy: { createdAt: "desc" as const }, include: { reviewer: { select: { name: true } } } },
};

export const subjectId = (c: { analysis: { userId: string } | null; identity: { userId: string } | null }) => c.analysis?.userId ?? c.identity?.userId;

/** A reviewer may open unassigned cases and their own; never a case about their own content. */
export async function reviewableCase(id: string, reviewerId: string) {
  const c = await db.reviewCase.findUnique({ where: { id }, include });
  if (!c || subjectId(c) === reviewerId) return fail(404, "Case not found");
  if (c.assigneeId && c.assigneeId !== reviewerId) return fail(403, "This case is assigned to another reviewer");
  return c;
}

export async function claimCase(id: string, reviewerId: string) {
  const c = await reviewableCase(id, reviewerId);
  if (c.status === "DECIDED") return fail(409, "Case is already decided");
  if (c.status === "APPEALED" && c.decisions.some((d) => d.reviewerId === reviewerId)) return fail(403, "An appeal must be reviewed by a different person");
  const r = await db.reviewCase.updateMany({ where: { id, assigneeId: null }, data: { assigneeId: reviewerId, status: c.status === "APPEALED" ? "APPEALED" : "ASSIGNED" } });
  if (!r.count && c.assigneeId !== reviewerId) return fail(409, "Another reviewer claimed this case");
  await audit({ actorId: reviewerId, action: "review.claim", target: id });
}

export async function decideCase(id: string, reviewerId: string, verdict: Verdict, rationale: string) {
  const c = await reviewableCase(id, reviewerId);
  if (c.assigneeId !== reviewerId) return fail(409, "Claim the case before recording a decision");
  await db.$transaction(async (tx) => {
    const r = await tx.reviewCase.updateMany({ where: { id, status: { in: ["ASSIGNED", "APPEALED"] } }, data: { status: "DECIDED" } });
    if (!r.count) fail(409, "Case is already decided");
    await tx.reviewDecision.create({ data: { caseId: id, reviewerId, verdict, rationale } });
    if (c.identity) {
      const status = verdict === "NO_CONCERN" ? "VERIFIED" : verdict === "CONCERN_CONFIRMED" ? "NOT_VERIFIED" : "NEEDS_REVIEW";
      await tx.identitySession.update({ where: { id: c.identity.id }, data: { status } });
    }
  });
  await audit({ actorId: reviewerId, action: "review.decide", target: id, meta: { verdict } });
  // Biometric images are removed as soon as there is a conclusive outcome.
  if (c.identity && verdict === "NO_CONCERN") await purgeBiometrics(c.identity.id);
  const href = c.analysis ? `/analyses/${c.analysis.id}` : `/identity/${c.identity!.id}/result`;
  await notify(subjectId(c)!, "review", "A reviewer recorded a decision", "Open the item to read the outcome and rationale.", href);
}
