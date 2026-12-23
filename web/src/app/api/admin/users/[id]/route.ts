import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { disableMfa } from "@/lib/server/services/auth";
import { revokeSessions } from "@/lib/server/session";
import { audit } from "@/lib/server/audit";

export const PATCH = route({ roles: ["ADMIN"], limit: [60, 600] }, async ({ req, params, user }) => {
  const input = await body(req, z.object({ role: z.enum(["USER", "REVIEWER", "ADMIN"]).optional(), status: z.enum(["ACTIVE", "SUSPENDED"]).optional(), resetMfa: z.literal(true).optional() }));
  if (params.id === user.id) fail(409, "Administrators cannot change their own account here");
  const target = await db.user.findUnique({ where: { id: params.id } });
  if (!target || target.status === "DELETED") return fail(404, "User not found");
  const { resetMfa, ...data } = input;
  if (resetMfa) await disableMfa(target.id);
  await db.user.update({ where: { id: target.id }, data });
  // Any privilege change forces a fresh sign-in.
  await revokeSessions(target.id);
  if (data.role && data.role !== "REVIEWER") await db.reviewCase.updateMany({ where: { assigneeId: target.id, status: { not: "DECIDED" } }, data: { assigneeId: null, status: "OPEN" } });
  await audit({ actorId: user.id, action: "admin.user_updated", target: target.id, meta: { role: data.role ?? null, status: data.status ?? null, resetMfa: !!resetMfa } });
});
