import "server-only";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";

/** The full key is returned once; only its hash is stored. */
export async function createApiKey(userId: string, name: string) {
  const key = `vk_${randomToken()}`;
  await db.apiKey.create({ data: { userId, name, prefix: key.slice(0, 10), tokenHash: sha256(key) } });
  return key;
}

export async function resolveApiKey(key: string | undefined) {
  if (!key?.startsWith("vk_") || key.length > 100) return null;
  const found = await db.apiKey.findUnique({ where: { tokenHash: sha256(key) }, include: { user: true } });
  if (!found || found.revokedAt || found.user.status !== "ACTIVE") return null;
  await db.apiKey.update({ where: { id: found.id }, data: { lastUsedAt: new Date() } });
  return found.user;
}
