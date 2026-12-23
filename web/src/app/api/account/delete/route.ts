import { z } from "zod";
import { cookies } from "next/headers";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { verifyPassword } from "@/lib/server/password";
import { purgeBiometrics } from "@/lib/server/services/media";
import { deleteObject } from "@/lib/server/storage";
import { revokeSessions, SESSION_COOKIE } from "@/lib/server/session";
import { audit } from "@/lib/server/audit";

export const POST = route({ limit: [3, 900] }, async ({ req, user }) => {
  const { password } = await body(req, z.object({ password: z.string().max(128) }));
  if (!(await verifyPassword(user.passwordHash, password))) fail(403, "Password is incorrect");
  if (user.role === "ADMIN" && (await db.user.count({ where: { role: "ADMIN", status: "ACTIVE" } })) === 1) fail(409, "You are the only administrator");
  for (const i of await db.identitySession.findMany({ where: { userId: user.id } })) await purgeBiometrics(i.id);
  for (const f of await db.evidenceFrame.findMany({ where: { analysis: { userId: user.id } } })) await deleteObject(f.storageKey);
  for (const m of await db.mediaFile.findMany({ where: { ownerId: user.id } })) await deleteObject(m.storageKey);
  await revokeSessions(user.id);
  // The row is anonymised rather than removed so reviewer decisions keep a valid author.
  await db.$transaction([
    db.mediaFile.deleteMany({ where: { ownerId: user.id } }),
    db.identitySession.deleteMany({ where: { userId: user.id } }),
    db.notification.deleteMany({ where: { userId: user.id } }),
    db.authToken.deleteMany({ where: { userId: user.id } }),
    db.recoveryCode.deleteMany({ where: { userId: user.id } }),
    db.reviewCase.updateMany({ where: { assigneeId: user.id, status: { not: "DECIDED" } }, data: { assigneeId: null, status: "OPEN" } }),
    db.user.update({ where: { id: user.id }, data: { email: `deleted-${user.id}@invalid`, name: "Deleted user", passwordHash: "-", status: "DELETED", mfaEnabled: false, mfaSecretEnc: null, mfaPendingEnc: null } }),
  ]);
  (await cookies()).delete(SESSION_COOKIE);
  await audit({ actorId: user.id, action: "privacy.account_deleted", target: user.id });
});
