import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { verifyPassword } from "@/lib/server/password";
import { setPassword } from "@/lib/server/services/auth";
import { passwordSchema } from "@/lib/password-policy";

export const POST = route({ limit: [5, 900] }, async ({ req, user, sessionId }) => {
  const { current, password } = await body(req, z.object({ current: z.string().max(128), password: passwordSchema }));
  if (!(await verifyPassword(user.passwordHash, current))) fail(403, "Current password is incorrect");
  await setPassword(user.id, password, sessionId);
});
