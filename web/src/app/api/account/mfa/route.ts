import { z } from "zod";
import QRCode from "qrcode";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { decrypt } from "@/lib/server/crypto";
import { verifyPassword } from "@/lib/server/password";
import { consumeTotp, disableMfa, encryptSecret, newRecoveryCodes } from "@/lib/server/services/auth";
import { newSecret, verifyTotp } from "@/lib/totp";
import { revokeSessions } from "@/lib/server/session";
import { audit } from "@/lib/server/audit";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), password: z.string().max(128) }),
  z.object({ action: z.literal("confirm"), code: z.string().max(6) }),
  z.object({ action: z.literal("disable"), password: z.string().max(128), code: z.string().max(6) }),
]);

export const POST = route({ limit: [10, 600] }, async ({ req, user, sessionId }) => {
  const input = await body(req, schema);
  if (input.action === "start") {
    if (user.mfaEnabled) fail(409, "MFA is already enabled");
    if (!(await verifyPassword(user.passwordHash, input.password))) fail(403, "Password is incorrect");
    const secret = newSecret();
    await db.user.update({ where: { id: user.id }, data: { mfaPendingEnc: encryptSecret(secret, user.id) } });
    const uri = `otpauth://totp/VERITAS%20AI:${encodeURIComponent(user.email)}?secret=${secret}&issuer=VERITAS%20AI`;
    return { secret, qr: await QRCode.toDataURL(uri, { margin: 1, width: 220 }) };
  }
  if (input.action === "confirm") {
    if (!user.mfaPendingEnc) return fail(400, "Start MFA setup first");
    const secret = decrypt(Buffer.from(user.mfaPendingEnc, "base64"), user.id).toString();
    const step = verifyTotp(secret, input.code);
    if (step === null) return fail(400, "That code is not valid");
    await db.user.update({ where: { id: user.id }, data: { mfaEnabled: true, mfaSecretEnc: user.mfaPendingEnc, mfaPendingEnc: null, mfaLastStep: step } });
    await revokeSessions(user.id, sessionId);
    await audit({ actorId: user.id, action: "auth.mfa_enabled", target: user.id });
    return { recoveryCodes: await newRecoveryCodes(user.id) };
  }
  if (!(await verifyPassword(user.passwordHash, input.password)) || !(await consumeTotp(user, input.code))) fail(403, "Password or code is incorrect");
  await disableMfa(user.id);
  await audit({ actorId: user.id, action: "auth.mfa_disabled", target: user.id });
});
