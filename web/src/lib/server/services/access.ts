import "server-only";
import type { User } from "@prisma/client";
import { staffNeedsMfa } from "../session";

/** Owner, or a reviewer who may work the case. Administrators get no access to user media. */
export function canViewAnalysis(a: { userId: string; reviewCase: { assigneeId: string | null } | null }, user: User) {
  if (a.userId === user.id) return true;
  return user.role === "REVIEWER" && !staffNeedsMfa(user) && !!a.reviewCase && (a.reviewCase.assigneeId === null || a.reviewCase.assigneeId === user.id);
}

export const fileResponse = (data: Buffer, mime: string) =>
  new Response(new Uint8Array(data), { headers: { "Content-Type": mime, "Cache-Control": "private, no-store", "Content-Security-Policy": "default-src 'none'; sandbox", "X-Content-Type-Options": "nosniff" } });
