import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { hashPassword } from "@/lib/server/password";
import { passwordSchema } from "@/lib/password-policy";
import { getSettings } from "@/lib/server/settings";
import { createSession } from "@/lib/server/session";
import { sendVerification } from "@/lib/server/services/verification";
import { audit } from "@/lib/server/audit";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.email("Enter a valid email address").max(200).transform((v) => v.toLowerCase()),
  password: passwordSchema,
  consent: z.literal(true, "Accept the privacy terms to continue"),
});

export const POST = route({ auth: "none", limit: [5, 600] }, async ({ req }) => {
  const input = await body(req, schema);
  if (!(await getSettings()).registrationOpen) fail(403, "Registration is currently closed");
  // Known limitation: without email delivery, sign-up reveals that an address is taken (rate limited).
  if (await db.user.findUnique({ where: { email: input.email } })) fail(409, "An account cannot be created with this email");
  const user = await db.user.create({ data: { name: input.name, email: input.email, passwordHash: await hashPassword(input.password) } });
  await createSession(user.id, "WEB");
  await sendVerification(user);
  await audit({ actorId: user.id, action: "auth.register", target: user.id });
});
