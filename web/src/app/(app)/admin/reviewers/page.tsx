import Link from "next/link";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { UserActions } from "@/components/user-row-actions";
import { Empty, PageHeader, StatusBadge, Table } from "@/components/ui";

export const metadata = { title: "Reviewer management" };

export default async function Page() {
  await requireUser(["ADMIN"]);
  const rows = await db.user.findMany({ where: { role: "REVIEWER", status: { not: "DELETED" } }, include: { _count: { select: { decisions: true, assignedCases: { where: { status: { not: "DECIDED" } } } } } } });
  return (<>
    <PageHeader eyebrow="Administration" title="Reviewer Management" subtitle="Access, workload and account status." actions={<Link href="/admin/users" className="btn-primary">Add or promote a reviewer</Link>} />
    <div className="card">{!rows.length ? <Empty title="No reviewers yet" /> : (
      <Table head={["Reviewer", "Status", "Open cases", "Decisions", "MFA", "Actions"]}>{rows.map((u) => <tr key={u.id}><td><p className="font-medium">{u.name}</p><p className="text-xs text-muted">{u.email}</p></td><td><StatusBadge status={u.status} /></td><td>{u._count.assignedCases}</td><td>{u._count.decisions}</td><td>{u.mfaEnabled ? "On" : "Off"}</td><td><UserActions id={u.id} role={u.role} status={u.status} mfa={u.mfaEnabled} /></td></tr>)}</Table>
    )}</div>
  </>);
}
