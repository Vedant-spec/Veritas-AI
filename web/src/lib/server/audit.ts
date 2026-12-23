import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { sha256 } from "./crypto";

type Entry = { actorId?: string | null; action: string; target?: string | null; meta?: Record<string, string | number | boolean | null> };

const canonical = (v: unknown): string =>
  v && typeof v === "object"
    ? `{${Object.entries(v as object).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => `${JSON.stringify(k)}:${canonical(x)}`).join(",")}}`
    : JSON.stringify(v ?? null);

export const auditHash = (prev: string, e: { at: Date; actorId: string | null; action: string; target: string | null; meta: unknown }) =>
  sha256([prev, e.at.toISOString(), e.actorId ?? "", e.action, e.target ?? "", canonical(e.meta)].join("\n"));

export async function audit(entry: Entry) {
  await db.$transaction(async (tx) => {
    // Serialises writers so the chain cannot fork.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(727001)`;
    const last = await tx.auditEvent.findFirst({ orderBy: { seq: "desc" }, select: { hash: true } });
    const row = { at: new Date(), actorId: entry.actorId ?? null, action: entry.action, target: entry.target ?? null, meta: entry.meta ?? null };
    const prevHash = last?.hash ?? "genesis";
    await tx.auditEvent.create({ data: { ...row, meta: row.meta ?? Prisma.JsonNull, prevHash, hash: auditHash(prevHash, row) } });
  });
}

export async function verifyAuditChain() {
  let prev = "genesis", cursor = 0, checked = 0;
  for (;;) {
    const rows = await db.auditEvent.findMany({ where: { seq: { gt: cursor } }, orderBy: { seq: "asc" }, take: 500 });
    if (!rows.length) return { ok: true as const, checked };
    for (const r of rows) {
      if (r.prevHash !== prev || r.hash !== auditHash(prev, r)) return { ok: false as const, checked, brokenAt: r.seq };
      prev = r.hash; cursor = r.seq; checked++;
    }
  }
}
