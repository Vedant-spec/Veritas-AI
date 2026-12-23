import { route } from "@/lib/server/api";
import { db } from "@/lib/server/db";

export const GET = route({ auth: "extension" }, async ({ user }) => ({ name: user.name, email: user.email }));
export const DELETE = route({ auth: "extension" }, async ({ sessionId }) => {
  await db.session.update({ where: { id: sessionId }, data: { revokedAt: new Date() } });
});
