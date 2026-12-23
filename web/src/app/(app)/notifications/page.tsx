import Link from "next/link";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { ActionButton, ApiForm } from "@/components/api-form";
import { Badge, dt, Empty, PageHeader, Table } from "@/components/ui";

export const metadata = { title: "Notifications" };

export default async function Page() {
  const user = await requireUser();
  const rows = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 });
  return (<>
    <PageHeader eyebrow="Account" title="Notifications" actions={rows.some((r) => !r.readAt) && <ActionButton url="/api/notifications" label="Mark all read" />} />
    <div className="card">{!rows.length ? <Empty title="You are all caught up" /> : (
      <Table head={["Date / item", "Status", "Action"]}>{rows.map((n) => <tr key={n.id}><td><p className="font-medium">{n.title}</p><p className="text-xs text-muted">{n.body}</p><p className="text-xs text-muted/70">{dt(n.createdAt)}</p></td><td>{n.readAt ? <Badge>Read</Badge> : <Badge tone="good">New</Badge>}</td><td>{n.href && <Link className="text-cyan hover:underline" href={n.href}>View</Link>}</td></tr>)}</Table>
    )}</div>
    <section className="card mt-4 max-w-lg"><h2 className="eyebrow mb-3">Preferences</h2>
      <ApiForm action="/api/account/profile" method="PATCH" submit="Save preferences" success="Saved." fields={[
        { name: "notifyScans", label: "Tell me when a scan finishes or fails", type: "checkbox", defaultValue: user.notifyScans },
        { name: "notifyReviews", label: "Tell me about human review updates", type: "checkbox", defaultValue: user.notifyReviews },
      ]} />
    </section>
  </>);
}
