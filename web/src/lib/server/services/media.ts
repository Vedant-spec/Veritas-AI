import "server-only";
import sharp from "sharp";
import { sniff } from "@/lib/filetype";
import { db } from "../db";
import { deleteObject, putObject } from "../storage";
import { sha256 } from "../crypto";
import { fail } from "../api";
import { getSettings } from "../settings";

export async function readUpload(file: unknown, families: ("image" | "video")[]) {
  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose a file to upload");
  const s = await getSettings();
  const head = Buffer.from(await file.slice(0, 16).arrayBuffer());
  const type = sniff(head);
  if (!type || !families.includes(type.family)) return fail(415, `Unsupported file. Allowed: ${families.includes("image") ? "JPG, PNG, WEBP" : ""}${families.length === 2 ? ", " : ""}${families.includes("video") ? "MP4, WEBM" : ""}`);
  const limitMb = type.family === "image" ? s.maxImageMb : s.maxVideoMb;
  if (file.size > limitMb * 1024 * 1024) return fail(413, `File is larger than the ${limitMb} MB limit`);
  let data: Buffer = Buffer.from(await file.arrayBuffer());
  if (type.family === "image") {
    try {
      // Full decode guards against malformed files; the pixel cap guards against decompression bombs.
      await sharp(data, { limitInputPixels: 40_000_000, failOn: "error" }).stats();
    } catch {
      return fail(422, "The image is damaged or too large in pixels");
    }
  }
  return { data, type, name: file.name.replace(/[^\p{L}\p{N} ._()-]/gu, "_").slice(0, 120) || `upload.${type.ext}` };
}

/** Re-encodes to JPEG, applying orientation and dropping metadata such as GPS. */
export const sanitizeImage = (data: Buffer) => sharp(data, { limitInputPixels: 40_000_000 }).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();

export async function purgeExpired() {
  const now = new Date();
  const media = await db.mediaFile.findMany({ where: { purgeAfter: { lt: now }, purgedAt: null }, take: 100 });
  for (const m of media) {
    await deleteObject(m.storageKey);
    const frames = await db.evidenceFrame.findMany({ where: { analysis: { mediaId: m.id } } });
    for (const f of frames) await deleteObject(f.storageKey);
    await db.evidenceFrame.deleteMany({ where: { id: { in: frames.map((f) => f.id) } } });
    await db.mediaFile.update({ where: { id: m.id }, data: { purgedAt: now } });
  }
  const ids = await db.identitySession.findMany({ where: { purgeAfter: { lt: now }, OR: [{ captureKey: { not: null } }, { referenceKey: { not: null } }, { turnKey: { not: null } }] }, take: 100 });
  for (const i of ids) await purgeBiometrics(i.id);
  await db.authToken.deleteMany({ where: { expiresAt: { lt: now } } });
  await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(now.getTime() - 86_400_000) } } });
  return media.length + ids.length;
}

export async function purgeBiometrics(identityId: string) {
  const i = await db.identitySession.findUnique({ where: { id: identityId } });
  if (!i) return;
  for (const key of [i.captureKey, i.turnKey, i.referenceKey]) if (key) await deleteObject(key);
  await db.identitySession.update({ where: { id: i.id }, data: { captureKey: null, turnKey: null, referenceKey: null } });
}

export async function storeMedia(ownerId: string, kind: "IMAGE" | "VIDEO", mime: string, data: Buffer) {
  const s = await getSettings();
  const storageKey = await putObject(data);
  return db.mediaFile.create({ data: { ownerId, kind, mime, size: data.length, sha256: sha256(data), storageKey, purgeAfter: new Date(Date.now() + s.retentionDays * 86_400_000) } });
}
