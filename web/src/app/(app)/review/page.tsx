import Link from "next/link";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { Badge, dt, Empty, PageHeader, Stat, StatusBadge, Table } from "@/components/ui";

export const metadata = { title: "Reviewer dashboard" };

export default async function Page() {
  const user = await requireUser(["REVIEWER"]);
  const notOwn = { NOT: [{ analysis: { userId: user.id } }, { identity: { userId: user.id } }] };
  const [queue, open, mine, decided] = await Promise.all([
    db.reviewCase.findMany({ where: { status: { not: "DECIDED" }, OR: [{ assigneeId: null }, { assigneeId: user.id }], AND: notOwn }, orderBy: [{ priority: "desc" }, { createdAt: "asc" }], take: 50, include: { analysis: true, identity: true } }),
    db.reviewCase.count({ where: { status: { not: "DECIDED" }, assigneeId: null } }),
    db.reviewCase.count({ where: { status: { not: "DECIDED" }, assigneeId: user.id } }),
    db.reviewDecision.count({ where: { reviewerId: user.id } }),
  ]);
  return (<>
    <PageHeader eyebrow="Reviewer" title="Reviewer Dashboard" subtitle="Cases awaiting human judgement, highest priority first." />
    <div className="grid gap-4 sm:grid-cols-3"><Stat label="Unassigned" value={open} /><Stat label="Assigned to me" value={mine} /><Stat label="Decisions recorded" value={decided} /></div>
    <div className="card mt-4">{!queue.length ? <Empty title="The queue is empty" /> : (
      <Table head={["Case", "Type", "Priority", "Status", "Action"]}>{queue.map((c) => (
        <tr key={c.id}><td><p className="max-w-sm truncate font-medium">{c.analysis?.fileName ?? c.identity?.label}</p><p className="max-w-sm truncate text-xs text-muted">{c.reason} · {dt(c.createdAt)}</p></td><td>{c.analysis ? "Media" : "Identity"}</td><td><Badge tone={c.priority >= 2 ? "bad" : "warn"}>{c.priority >= 2 ? "High" : "Normal"}</Badge></td><td><StatusBadge status={c.status} /></td><td><Link className="text-cyan hover:underline" href={`/review/${c.id}`}>Open</Link></td></tr>
      ))}</Table>
    )}</div>
  </>);
}
