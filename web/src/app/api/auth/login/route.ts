import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { login } from "@/lib/server/services/auth";

const schema = z.object({ email: z.string().max(200).transform((v) => v.trim().toLowerCase()), password: z.string().min(1).max(128) });

export const POST = route({ auth: "none", limit: [10, 300] }, async ({ req }) => {
  const { email, password } = await body(req, schema);
  return login(email, password);
});
