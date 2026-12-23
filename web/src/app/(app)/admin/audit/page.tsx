import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { verifyAuditChain } from "@/lib/server/audit";
import { dt, Empty, PageHeader, Pager, Table } from "@/components/ui";

export const metadata = { title: "Audit logs" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireUser(["ADMIN"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.slice(0, 100);
  const where = q ? { OR: [{ action: { contains: q } }, { actorId: q }, { target: q }] } : {};
  const [rows, total, chain] = await Promise.all([db.auditEvent.findMany({ where, orderBy: { seq: "desc" }, skip: (page - 1) * 30, take: 30 }), db.auditEvent.count({ where }), verifyAuditChain()]);
  const actors = new Map((await db.user.findMany({ where: { id: { in: rows.flatMap((r) => r.actorId ?? []) } }, select: { id: true, email: true } })).map((u) => [u.id, u.email]));
  return (<>
    <PageHeader eyebrow="Administration" title="Audit Logs" subtitle="Hash-chained record of sensitive actions." />
    <p role="status" className={`mb-4 rounded-xl border p-3 text-sm ${chain.ok ? "border-emerald/50 text-emerald" : "border-crit text-crit"}`}>{chain.ok ? `Integrity check passed for ${chain.checked} entries.` : `INTEGRITY FAILURE at entry ${chain.brokenAt}. Investigate immediately.`}</p>
    <form role="search" className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Action, actor ID or target ID" aria-label="Search audit log" className="input max-w-xs" /><button className="btn-ghost">Search</button></form>
    <div className="card">{!rows.length ? <Empty title="No matching entries" /> : (
      <Table head={["When", "Actor", "Action", "Target", "Details"]}>{rows.map((r) => <tr key={r.seq}><td className="whitespace-nowrap text-xs text-muted">{dt(r.at)}</td><td className="text-xs">{(r.actorId && actors.get(r.actorId)) ?? r.actorId ?? "anonymous"}</td><td className="font-mono text-xs">{r.action}</td><td className="font-mono text-xs text-muted">{r.target}</td><td className="max-w-xs truncate text-xs text-muted">{r.meta ? JSON.stringify(r.meta) : ""}</td></tr>)}</Table>
    )}<Pager page={page} pages={Math.ceil(total / 30)} params={{ q }} /></div>
  </>);
}
