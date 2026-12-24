import Link from "next/link";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { dt, Empty, PageHeader, StatusBadge, Table } from "@/components/ui";
import { identityHref } from "@/lib/identity";

export const metadata = { title: "Identity verification" };

export default async function Identity() {
  const user = await requireUser();
  const rows = await db.identitySession.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 });
  return (<>
    <PageHeader eyebrow="Identity" title="Identity Verification" subtitle="Consent-based comparison of a live photo with a reference you are authorised to use. A person makes the final call." actions={<Link href="/identity/new" className="btn-primary">New check</Link>} />
    <div className="card">{!rows.length ? <Empty title="No checks yet" hint="Start with informed consent, then capture and compare." href="/identity/new" action="Start a check" /> : (
      <Table head={["Check", "Created", "Status", "Action"]}>{rows.map((r) => <tr key={r.id}><td className="font-medium">{r.label}</td><td className="text-xs text-muted">{dt(r.createdAt)}</td><td><StatusBadge status={r.status} /></td><td><Link className="btn-ghost !min-h-9 !px-4" href={identityHref(r)}>Open</Link></td></tr>)}</Table>
    )}</div>
  </>);
}
