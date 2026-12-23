import "server-only";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { currentSession, hasRole, staffNeedsMfa } from "./session";

/** Server-side guard for pages. */
export async function requireUser(roles?: Role[]) {
  const s = await currentSession();
  if (!s) redirect("/login");
  if (roles) {
    if (!hasRole(s.user, roles)) redirect("/dashboard?denied=1");
    if (staffNeedsMfa(s.user)) redirect("/settings/security?mfa=required");
  }
  return s.user;
}
