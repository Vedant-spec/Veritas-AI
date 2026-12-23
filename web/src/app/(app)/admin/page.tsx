import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { dailyCounts } from "@/lib/server/stats";
import { Badge, PageHeader, Stat } from "@/components/ui";
import { ActivityChart } from "@/components/charts";

export const metadata = { title: "Admin dashboard" };

export default async function Page() {
  await requireUser(["ADMIN"]);
  const since = new Date(Date.now() - 86_400_000);
  const [users, scans, openCases, failed, queued, loginFails, activity, ai] = await Promise.all([
    db.user.count({ where: { status: "ACTIVE" } }), db.analysis.count(), db.reviewCase.count({ where: { status: { not: "DECIDED" } } }),
    db.analysis.count({ where: { status: "FAILED", createdAt: { gte: since } } }), db.analysis.count({ where: { status: { in: ["QUEUED", "PROCESSING"] } } }),
    db.auditEvent.count({ where: { action: { in: ["auth.login_failed", "auth.locked"] }, at: { gte: since } } }), dailyCounts(14),
    fetch(new URL("/health", env().AI_SERVICE_URL), { signal: AbortSignal.timeout(2000), cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<{ mode: string }>) : null)).catch(() => null),
  ]);
  return (<>
    <PageHeader eyebrow="Administration" title="Admin Dashboard" subtitle="Platform usage, security signals and operational health." />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Active users" value={users} /><Stat label="Total scans" value={scans} /><Stat label="Open review cases" value={openCases} /><Stat label="Failed sign-ins, 24h" value={loginFails} /></div>
    <div className="mt-4 grid gap-4 lg:grid-cols-3">
      <section className="card lg:col-span-2"><h2 className="eyebrow mb-3">Platform scans, last 14 days</h2><ActivityChart data={activity} label="Scans" /></section>
      <section className="card"><h2 className="eyebrow mb-3">Operational health</h2><ul className="space-y-3 text-sm">
        <li className="flex justify-between">Database <Badge tone="good">Connected</Badge></li>
        <li className="flex justify-between">AI service <Badge tone={ai ? "good" : "bad"}>{ai ? "Reachable" : "Unreachable"}</Badge></li>
        <li className="flex justify-between">Detection mode <Badge tone={ai?.mode === "production" ? "good" : "warn"}>{ai?.mode ?? "unknown"}</Badge></li>
        <li className="flex justify-between">Jobs waiting <strong>{queued}</strong></li><li className="flex justify-between">Failed jobs, 24h <strong>{failed}</strong></li>
      </ul></section>
    </div>
  </>);
}
