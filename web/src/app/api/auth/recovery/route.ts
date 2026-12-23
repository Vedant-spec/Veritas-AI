import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { checkCredentials, consumeRecoveryCode, disableMfa } from "@/lib/server/services/auth";
import { revokeSessions } from "@/lib/server/session";
import { audit } from "@/lib/server/audit";

const schema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("recovery_code"), email: z.string().max(200), password: z.string().max(128), code: z.string().max(20) }),
  z.object({ method: z.literal("admin"), email: z.email("Enter a valid email address") }),
]);

export const POST = route({ auth: "none", limit: [5, 900] }, async ({ req }) => {
  const input = await body(req, schema);
  const email = input.email.trim().toLowerCase();
  if (input.method === "recovery_code") {
    const user = await checkCredentials(email, input.password);
    if (!(await consumeRecoveryCode(user.id, input.code))) return fail(401, "That recovery code is not valid");
    await disableMfa(user.id);
    await revokeSessions(user.id);
    await audit({ actorId: user.id, action: "auth.mfa_recovered", target: user.id });
    return { message: "MFA was removed. Sign in and set it up again." };
  }
  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    const admins = await db.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
    await db.notification.createMany({ data: admins.map((a) => ({ userId: a.id, title: "Account recovery requested", body: `Verify the requester's identity out of band before resetting MFA for ${email}.`, href: "/admin/users" })) });
    await audit({ action: "auth.recovery_requested", target: user.id });
  }
  return { message: "If that account exists, an administrator has been asked to review it." };
});
