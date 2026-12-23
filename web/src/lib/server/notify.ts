import "server-only";
import { db } from "./db";

export async function notify(userId: string, kind: "scan" | "review" | "security", title: string, body: string, href?: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { notifyScans: true, notifyReviews: true } });
  if (!user || (kind === "scan" && !user.notifyScans) || (kind === "review" && !user.notifyReviews)) return;
  await db.notification.create({ data: { userId, title, body, href } });
}
