import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { consumeToken, findToken, setPassword } from "@/lib/server/services/auth";
import { passwordSchema } from "@/lib/password-policy";

export const POST = route({ auth: "none", limit: [6, 900] }, async ({ req }) => {
  const { token, password } = await body(req, z.object({ token: z.string().min(20).max(100), password: passwordSchema }));
  const t = await findToken(token, "PASSWORD_RESET");
  if (!t) return fail(400, "This reset link is invalid or has expired");
  await consumeToken(t.id);
  await setPassword(t.userId, password);
});
