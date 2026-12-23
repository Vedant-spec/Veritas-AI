import "server-only";
import { notFound, redirect } from "next/navigation";
import { db } from "./db";
import { requireUser } from "./page";

/** Loads the signed-in user's analysis, or 404. With `completed`, unfinished jobs go to progress. */
export async function loadAnalysis(params: Promise<{ id: string }>, completed = true) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const a = await db.analysis.findFirst({ where: { id, userId: user.id }, include: { media: true, model: true, frames: { orderBy: { index: "asc" } }, reviewCase: { include: { decisions: { orderBy: { createdAt: "desc" } } } } } });
  if (!a) notFound();
  if (completed && a.status !== "COMPLETED") redirect(`/analyses/${id}/progress`);
  return a;
}
