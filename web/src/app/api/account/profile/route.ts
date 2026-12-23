import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";

export const PATCH = route({ limit: [20, 600] }, async ({ req, user }) => {
  const data = await body(req, z.object({ name: z.string().trim().min(2).max(80).optional(), notifyScans: z.boolean().optional(), notifyReviews: z.boolean().optional() }));
  await db.user.update({ where: { id: user.id }, data });
});
