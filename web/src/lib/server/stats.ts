import "server-only";
import { db } from "./db";

/** Daily analysis counts for the last `days` days; scoped to one user when userId is given. */
export async function dailyCounts(days: number, userId?: string) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const rows = await db.analysis.findMany({ where: { createdAt: { gte: start }, userId }, select: { createdAt: true } });
  return Array.from({ length: days }, (_, i) => {
    const key = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    return { day: key.slice(5), count: rows.filter((r) => r.createdAt.toISOString().startsWith(key)).length };
  });
}
