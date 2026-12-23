import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { hashPassword } from "@/lib/server/password";
import { passwordSchema } from "@/lib/password-policy";
import { audit } from "@/lib/server/audit";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().transform((v) => v.toLowerCase()),
  password: passwordSchema,
  role: z.enum(["USER", "REVIEWER", "ADMIN"]),
});

export const POST = route({ roles: ["ADMIN"], limit: [30, 600] }, async ({ req, user }) => {
  const { password, ...data } = await body(req, schema);
  if (await db.user.findUnique({ where: { email: data.email } })) fail(409, "That email is already in use");
  const created = await db.user.create({ data: { ...data, passwordHash: await hashPassword(password) } });
  await audit({ actorId: user.id, action: "admin.user_created", target: created.id, meta: { role: data.role } });
});
