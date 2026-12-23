import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import type { Role, SessionKind, User } from "@prisma/client";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";

export const SESSION_COOKIE = "veritas_session";
const HOUR = 3600_000;
const LIFETIME = { WEB: 12 * HOUR, EXTENSION: 30 * 24 * HOUR };
const IDLE = { WEB: 2 * HOUR, EXTENSION: 14 * 24 * HOUR };

export const cookieOptions = (maxAgeSec: number) => ({
  httpOnly: true, sameSite: "lax" as const, secure: (process.env.APP_URL ?? "").startsWith("https://"), path: "/", maxAge: maxAgeSec,
});

export async function createSession(userId: string, kind: SessionKind) {
  const token = randomToken();
  const ua = (await headers()).get("user-agent") ?? "";
  await db.session.create({ data: { userId, kind, tokenHash: sha256(token), userAgent: ua.slice(0, 200), expiresAt: new Date(Date.now() + LIFETIME[kind]) } });
  if (kind === "WEB") (await cookies()).set(SESSION_COOKIE, token, cookieOptions(LIFETIME.WEB / 1000));
  return token;
}

export async function resolveToken(token: string | undefined, kind: SessionKind) {
  if (!token) return null;
  const s = await db.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  const now = Date.now();
  if (!s || s.kind !== kind || s.revokedAt || s.expiresAt.getTime() < now || now - s.lastSeenAt.getTime() > IDLE[kind] || s.user.status !== "ACTIVE") return null;
  if (now - s.lastSeenAt.getTime() > 60_000) await db.session.update({ where: { id: s.id }, data: { lastSeenAt: new Date() } });
  return { user: s.user, sessionId: s.id };
}

export const currentSession = cache(async () => resolveToken((await cookies()).get(SESSION_COOKIE)?.value, "WEB"));

export const revokeSessions = (userId: string, exceptId?: string) =>
  db.session.updateMany({ where: { userId, revokedAt: null, ...(exceptId ? { id: { not: exceptId } } : {}) }, data: { revokedAt: new Date() } });

export const staffNeedsMfa = (u: Pick<User, "role" | "mfaEnabled">) => process.env.REQUIRE_STAFF_MFA !== "false" && u.role !== "USER" && !u.mfaEnabled;

export const hasRole = (u: Pick<User, "role">, roles: Role[]) => roles.includes(u.role);
