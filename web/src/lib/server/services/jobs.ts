// Job processing. The Analysis and IdentitySession tables are the queue (FOR UPDATE SKIP LOCKED).
import { db } from "../db";
import { AiError, analyzeMedia, compareFaces } from "../ai-client";
import { deleteObject, getObject, putObject } from "../storage";
import { getSettings } from "../settings";
import { notify } from "../notify";
import { categorize, CATEGORY_LABEL } from "../../risk";
import { openCase } from "./analyses";

const MAX_ATTEMPTS = 3;
const STALE_MINUTES = 5;

export async function claimAnalysis(): Promise<string | null> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    UPDATE "Analysis" SET "status" = 'PROCESSING', "lockedAt" = now() at time zone 'utc', "attempts" = "attempts" + 1
    WHERE "id" = (SELECT "id" FROM "Analysis"
      WHERE ("status" = 'QUEUED' AND ("lockedAt" IS NULL OR "lockedAt" < now() at time zone 'utc' - interval '15 seconds'))
         OR ("status" = 'PROCESSING' AND "lockedAt" < now() at time zone 'utc' - make_interval(mins => ${STALE_MINUTES}::int))
      ORDER BY "createdAt" FOR UPDATE SKIP LOCKED LIMIT 1)
    RETURNING "id"`;
  return rows[0]?.id ?? null;
}

// Only advances jobs still PROCESSING, so a cancellation is never overwritten.
const advance = (id: string, data: object) => db.analysis.updateMany({ where: { id, status: "PROCESSING" }, data });

export async function processAnalysis(id: string) {
  const a = await db.analysis.findUnique({ where: { id }, include: { media: true } });
  if (!a) return;
  const written: string[] = [];
  try {
    if (a.attempts > MAX_ATTEMPTS) throw new AiError("Analysis failed after repeated attempts", false);
    await advance(id, { stage: "integrity", progress: 20 });
    const data = await getObject(a.media.storageKey);
    await advance(id, { stage: "signals", progress: 45 });
    const r = await analyzeMedia(data, a.media.mime, a.media.kind as "IMAGE" | "VIDEO");
    await advance(id, { stage: "combine", progress: 75 });
    const s = await getSettings();
    const category = categorize(r.score, { review: s.reviewThreshold, high: s.highThreshold });
    const frames: { analysisId: string; index: number; timestampMs: number; score: number; storageKey: string }[] = [];
    for (const f of r.frames) {
      const storageKey = await putObject(Buffer.from(f.image_b64, "base64"));
      written.push(storageKey);
      frames.push({ analysisId: id, index: f.index, timestampMs: f.timestamp_ms, score: f.score, storageKey });
    }
    const model = await db.aiModel.upsert({ where: { name_version_mode: r.model }, create: r.model, update: {} });
    await advance(id, { stage: "report", progress: 90 });
    const done = await db.$transaction(async (tx) => {
      const u = await tx.analysis.updateMany({
        where: { id, status: "PROCESSING" },
        data: { status: "COMPLETED", stage: "done", progress: 100, score: r.score, confidence: r.confidence, category, isDemo: r.model.mode === "demo", findings: r.findings, fileChecks: r.file_checks, provenance: r.provenance, limitations: r.limitations, modelId: model.id, completedAt: new Date(), lockedAt: null, error: null },
      });
      if (u.count) {
        await tx.evidenceFrame.deleteMany({ where: { analysisId: id } });
        await tx.evidenceFrame.createMany({ data: frames });
      }
      return u.count > 0;
    });
    if (!done) { for (const k of written) await deleteObject(k); return; }
    if (category !== "LOW") await openCase({ analysisId: id }, `Automated: ${CATEGORY_LABEL[category]}`, category === "HIGH" ? 2 : 1);
    await notify(a.userId, "scan", "Analysis complete", `${a.fileName}: ${CATEGORY_LABEL[category]}`, `/analyses/${id}`);
  } catch (e) {
    for (const k of written) await deleteObject(k);
    const message = e instanceof AiError ? e.message : "Unexpected processing error";
    const retry = e instanceof AiError && e.retryable && a.attempts < MAX_ATTEMPTS;
    if (!(e instanceof AiError)) console.error("job", id, e);
    await advance(id, retry ? { status: "QUEUED", stage: "queued", progress: 0, error: message } : { status: "FAILED", stage: "failed", error: message, lockedAt: null });
    if (!retry) await notify(a.userId, "scan", "Analysis failed", `${a.fileName}: ${message}`, `/analyses/${id}`);
  }
}

export async function claimIdentity(): Promise<string | null> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    UPDATE "IdentitySession" SET "status" = 'PROCESSING', "lockedAt" = now() at time zone 'utc', "attempts" = "attempts" + 1
    WHERE "id" = (SELECT "id" FROM "IdentitySession"
      WHERE ("status" = 'QUEUED' AND ("lockedAt" IS NULL OR "lockedAt" < now() at time zone 'utc' - interval '15 seconds'))
         OR ("status" = 'PROCESSING' AND "lockedAt" < now() at time zone 'utc' - make_interval(mins => ${STALE_MINUTES}::int))
      ORDER BY "createdAt" FOR UPDATE SKIP LOCKED LIMIT 1)
    RETURNING "id"`;
  return rows[0]?.id ?? null;
}

export async function processIdentity(id: string) {
  const s = await db.identitySession.findUnique({ where: { id } });
  if (!s?.captureKey || !s.referenceKey) return;
  const update = (data: object) => db.identitySession.updateMany({ where: { id, status: "PROCESSING" }, data: { lockedAt: null, ...data } });
  try {
    const turn = s.turnKey && s.challenge ? { turn: await getObject(s.turnKey), direction: s.challenge } : undefined;
    const r = await compareFaces(await getObject(s.captureKey), await getObject(s.referenceKey), turn);
    // The system never marks anyone verified on its own: a person always decides.
    const u = await update({ status: "NEEDS_REVIEW", similarity: r.similarity, liveness: r.liveness, signals: { signals: r.signals, limitations: r.limitations, photos: r.photo_checks }, isDemo: r.model.mode === "demo", completedAt: new Date() });
    if (!u.count) return;
    await openCase({ identityId: id }, "Identity verification awaiting human review", 1);
    await notify(s.userId, "review", "Identity check sent for review", s.label, `/identity/${id}/result`);
  } catch (e) {
    if (!(e instanceof AiError)) console.error("identity job", id, e);
    const retry = e instanceof AiError && e.retryable && s.attempts < MAX_ATTEMPTS;
    await db.identitySession.updateMany({ where: { id, status: "PROCESSING" }, data: retry ? { status: "QUEUED" } : { status: "FAILED", lockedAt: null } });
  }
}

/** Runs at most one job of each type. Returns true if any work was done. */
export async function tick() {
  const a = await claimAnalysis();
  if (a) await processAnalysis(a);
  const i = await claimIdentity();
  if (i) await processIdentity(i);
  return Boolean(a || i);
}
