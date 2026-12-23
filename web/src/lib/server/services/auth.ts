import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { TokenType, User } from "@prisma/client";
import { db } from "../db";
import { sendMail } from "../mailer";
import { env } from "../env";
import { decrypt, encrypt, randomToken, sha256 } from "../crypto";
import { hashPassword, verifyPassword } from "../password";
import { verifyTotp } from "../../totp";
import { fail } from "../api";
import { audit } from "../audit";
import { cookieOptions, createSession, revokeSessions } from "../session";

export const MFA_COOKIE = "veritas_mfa";

export async function issueToken(userId: string, type: TokenType, minutes: number, token = randomToken()) {
  await db.authToken.deleteMany({ where: { userId, type } });
  await db.authToken.create({ data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + minutes * 60_000) } });
  return token;
}

export async function findToken(token: string, type: TokenType) {
  const t = await db.authToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  return t && t.type === type && !t.usedAt && t.expiresAt > new Date() && t.user.status === "ACTIVE" ? t : null;
}

/** Atomically marks a token used so it cannot be redeemed twice. */
export async function consumeToken(id: string) {
  const r = await db.authToken.updateMany({ where: { id, usedAt: null }, data: { usedAt: new Date() } });
  if (!r.count) fail(400, "This link or code was already used");
}

export async function checkCredentials(email: string, password: string): Promise<User> {
  const user = await db.user.findUnique({ where: { email } });
  const locked = !!user?.lockedUntil && user.lockedUntil > new Date();
  const ok = await verifyPassword(user?.passwordHash, password);
  if (!user || !ok || locked || user.status !== "ACTIVE") {
    if (user && !ok && !locked) {
      const n = user.failedLogins + 1;
      await db.user.update({ where: { id: user.id }, data: { failedLogins: n >= 8 ? 0 : n, lockedUntil: n >= 8 ? new Date(Date.now() + 15 * 60_000) : null } });
      await audit({ actorId: user.id, action: n >= 8 ? "auth.locked" : "auth.login_failed", target: user.id });
    }
    return fail(401, "Email or password is incorrect, or the account is temporarily locked");
  }
  if (user.failedLogins) await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  return user;
}

/** Tells the account owner about a new sign-in. Not awaited: a slow mail server must not delay signing in. */
export function signInAlert(user: { name: string; email: string }) {
  const when = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  void sendMail(user.email, "New sign-in to your VERITAS AI account", `Hello ${user.name},

Your account was signed in to on ${when} (India time).

If this was you, there is nothing to do. If it was not, reset your password now, which also signs out every device:
${env().APP_URL}/forgot-password`).catch((e) => console.error("Sign-in alert failed:", (e as Error).message));
}

export async function login(email: string, password: string) {
  const user = await checkCredentials(email, password);
  if (user.mfaEnabled) {
    (await cookies()).set(MFA_COOKIE, await issueToken(user.id, "MFA_CHALLENGE", 5), cookieOptions(300));
    return { mfaRequired: true };
  }
  await createSession(user.id, "WEB");
  await audit({ actorId: user.id, action: "auth.login", target: user.id });
  signInAlert(user);
  return { mfaRequired: false };
}

/** Verifies a code against the user's active MFA secret and burns the time step. */
export async function consumeTotp(user: User, code: string) {
  if (!user.mfaSecretEnc) return false;
  const step = verifyTotp(decrypt(Buffer.from(user.mfaSecretEnc, "base64"), user.id).toString(), code, user.mfaLastStep);
  if (step === null) return false;
  const r = await db.user.updateMany({ where: { id: user.id, mfaLastStep: { lt: step } }, data: { mfaLastStep: step } });
  return r.count === 1;
}

export async function consumeRecoveryCode(userId: string, code: string) {
  const r = await db.recoveryCode.updateMany({ where: { userId, usedAt: null, codeHash: sha256(code.trim().toLowerCase()) }, data: { usedAt: new Date() } });
  return r.count === 1;
}

export const encryptSecret = (secret: string, userId: string) => encrypt(Buffer.from(secret), userId).toString("base64");

export async function newRecoveryCodes(userId: string) {
  const codes = Array.from({ length: 8 }, () => randomBytes(5).toString("hex"));
  await db.$transaction([
    db.recoveryCode.deleteMany({ where: { userId } }),
    db.recoveryCode.createMany({ data: codes.map((c) => ({ userId, codeHash: sha256(c) })) }),
  ]);
  return codes;
}

export async function setPassword(userId: string, password: string, keepSessionId?: string) {
  await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null } });
  await revokeSessions(userId, keepSessionId);
  await audit({ actorId: userId, action: "auth.password_changed", target: userId });
}

export async function disableMfa(userId: string) {
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { mfaEnabled: false, mfaSecretEnc: null, mfaPendingEnc: null, mfaLastStep: 0 } }),
    db.recoveryCode.deleteMany({ where: { userId } }),
  ]);
}
