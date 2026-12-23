import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { dailyCounts } from "@/lib/server/stats";
import { dt, Empty, PageHeader, RiskBadge, Stat } from "@/components/ui";
import { ActivityChart, RiskDonut } from "@/components/charts";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const [groups, verified, recent, activity] = await Promise.all([
    db.analysis.groupBy({ by: ["category"], where: { userId: user.id, status: "COMPLETED" }, _count: true }),
    db.identitySession.count({ where: { userId: user.id, status: "VERIFIED" } }),
    db.analysis.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 6 }),
    dailyCounts(14, user.id),
  ]);
  const n = (c: string) => groups.find((g) => g.category === c)?._count ?? 0;
  const [low, review, high] = [n("LOW"), n("NEEDS_REVIEW"), n("HIGH")];
  return (<>
    {(await searchParams).denied && <p role="alert" className="mb-4 rounded-xl border border-crit/50 p-3 text-sm text-crit">You do not have access to that area.</p>}
    <PageHeader eyebrow="Overview" title={`Welcome back, ${user.name.split(" ")[0]}`} subtitle="Your scans, findings and verification activity." actions={<Link href="/detect" className="btn-primary">New analysis</Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Completed scans" value={low + review + high} />
      <Stat label="Flagged" value={review + high} hint="Needs review or high indication" />
      <Stat label="Low indication" value={low} />
      <Stat label="Identity checks accepted" value={verified} />
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-5">
      <section className="card lg:col-span-3"><h2 className="eyebrow mb-3">Scans, last 14 days</h2><ActivityChart data={activity} label="Scans" /></section>
      <section className="card lg:col-span-2"><h2 className="eyebrow mb-4">Risk overview</h2><RiskDonut low={low} review={review} high={high} /></section>
    </div>
    <section className="card card-hover mt-4 flex flex-wrap items-center gap-4">
      <ShieldCheck size={40} aria-hidden className="pulse-glow text-emerald" />
      <div className="min-w-48 flex-1"><h2 className="font-bold">Scan anywhere with the browser extension</h2><p className="text-sm text-muted">Right-click any image on a web page and check it with VERITAS AI.</p></div>
      <Link href="/extension" className="btn-primary">Add extension</Link>
    </section>
    <section className="card mt-4">
      <h2 className="eyebrow mb-2">Recent activity</h2>
      {!recent.length ? <Empty title="No analyses yet" hint="Upload an image or video to get your first report." href="/detect" action="Start" /> : (
        <ul className="divide-y divide-line">{recent.map((a) => (
          <li key={a.id}><Link href={a.status === "COMPLETED" ? `/analyses/${a.id}` : `/analyses/${a.id}/progress`} className="flex flex-wrap items-center gap-3 py-3 text-sm hover:text-emerald">
            <span className="min-w-0 flex-1 truncate">{a.fileName}</span><span className="text-xs text-muted">{dt(a.createdAt)}</span><RiskBadge category={a.category} status={a.status} />
          </Link></li>
        ))}</ul>
      )}
    </section>
  </>);
}
