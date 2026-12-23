import { route } from "@/lib/server/api";
import { db } from "@/lib/server/db";

export const POST = route({}, async ({ user }) => {
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
});
