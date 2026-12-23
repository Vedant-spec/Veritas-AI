import "server-only";
import { notFound } from "next/navigation";
import { db } from "./db";
import { requireUser } from "./page";

export async function loadIdentity(params: Promise<{ id: string }>) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  return (await db.identitySession.findFirst({ where: { id, userId: user.id }, include: { consent: true, reviewCase: { include: { decisions: { orderBy: { createdAt: "desc" } } } } } })) ?? notFound();
}
