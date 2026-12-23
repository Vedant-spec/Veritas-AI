import Link from "next/link";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { dt, Empty, PageHeader, Pager, StatusBadge, Table } from "@/components/ui";

export const metadata = { title: "Review history" };

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser(["REVIEWER"]);
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [rows, total] = await Promise.all([
    db.reviewDecision.findMany({ where: { reviewerId: user.id }, orderBy: { createdAt: "desc" }, skip: (page - 1) * 20, take: 20, include: { case: { include: { analysis: true, identity: true } } } }),
    db.reviewDecision.count({ where: { reviewerId: user.id } }),
  ]);
  return (<>
    <PageHeader eyebrow="Reviewer" title="Review History" subtitle="Your recorded decisions and their appeal status." />
    <div className="card">{!rows.length ? <Empty title="No decisions yet" href="/review" action="Open the queue" /> : (
      <Table head={["Date / case", "Verdict", "Case status", "Action"]}>{rows.map((d) => <tr key={d.id}><td><p className="max-w-sm truncate">{d.case.analysis?.fileName ?? d.case.identity?.label}</p><p className="text-xs text-muted">{dt(d.createdAt)}</p></td><td>{d.verdict.replaceAll("_", " ")}</td><td><StatusBadge status={d.case.status} />{d.case.appealNote && <span className="ml-2 text-xs text-warn">appealed</span>}</td><td><Link className="text-cyan hover:underline" href={`/review/${d.caseId}`}>View</Link></td></tr>)}</Table>
    )}<Pager page={page} pages={Math.ceil(total / 20)} params={{}} /></div>
  </>);
}
