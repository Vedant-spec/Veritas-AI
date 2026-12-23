import "server-only";
import { db } from "../db";
import { fail } from "../api";
import { audit } from "../audit";
import { deleteObject } from "../storage";
import { readUpload, storeMedia } from "./media";

export async function createAnalysis(userId: string, file: unknown, opts: { source: "web" | "extension" | "api"; purpose: string; consent: boolean; families: ("image" | "video")[] }) {
  if (!opts.consent) return fail(400, "Confirm that you have permission to analyse this content");
  const active = await db.analysis.count({ where: { userId, status: { in: ["QUEUED", "PROCESSING"] } } });
  if (active >= 5) return fail(429, "You already have 5 analyses in progress");
  const up = await readUpload(file, opts.families);
  const media = await storeMedia(userId, up.type.family === "image" ? "IMAGE" : "VIDEO", up.type.mime, up.data);
  const analysis = await db.analysis.create({ data: { userId, mediaId: media.id, fileName: up.name, source: opts.source, purpose: opts.purpose.slice(0, 200) } });
  await audit({ actorId: userId, action: "analysis.create", target: analysis.id, meta: { source: opts.source } });
  return analysis;
}

/** Owner-scoped lookup. Missing and not-yours are indistinguishable to avoid ID probing. */
export async function ownedAnalysis(id: string, userId: string) {
  const a = await db.analysis.findFirst({ where: { id, userId }, include: { media: true, model: true, frames: { orderBy: { index: "asc" } }, reviewCase: { include: { decisions: { orderBy: { createdAt: "desc" } } } } } });
  return a ?? fail(404, "Analysis not found");
}

export async function removeAnalysis(id: string, userId: string) {
  const a = await ownedAnalysis(id, userId);
  for (const f of a.frames) await deleteObject(f.storageKey);
  await deleteObject(a.media.storageKey);
  await db.mediaFile.delete({ where: { id: a.mediaId } }); // cascades to analysis, frames and case
  await audit({ actorId: userId, action: "analysis.delete", target: id });
}

export async function openCase(where: { analysisId: string } | { identityId: string }, reason: string, priority: number) {
  return db.reviewCase.upsert({ where, create: { ...where, reason, priority }, update: {} });
}
