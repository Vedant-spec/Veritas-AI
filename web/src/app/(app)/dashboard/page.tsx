import Link from "next/link";
import { AlertTriangle, ImageIcon, ScanSearch, ShieldCheck, UserCheck, Video } from "lucide-react";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { dailyCounts } from "@/lib/server/stats";
import { dt, Empty, RiskBadge, Stat } from "@/components/ui";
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
    <section className="hero mb-4">
      <p className="eyebrow">Overview</p>
      <h1 className="mt-2 text-3xl font-extrabold">Welcome back, <span className="gradient-text">{user.name.split(" ")[0]}</span></h1>
      <p className="mt-2 max-w-lg text-muted">What would you like to check today?</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/detect/image" className="btn-primary"><ImageIcon size={17} aria-hidden /> Check an image</Link>
        <Link href="/detect/video" className="btn-ghost"><Video size={17} aria-hidden /> Check a video</Link>
        <Link href="/identity/new" className="btn-ghost"><UserCheck size={17} aria-hidden /> Verify a person</Link>
      </div>
    </section>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Completed scans" value={low + review + high} icon={<ScanSearch size={22} aria-hidden />} />
      <Stat label="Flagged" value={review + high} hint="Needs review or high indication" icon={<AlertTriangle size={22} aria-hidden />} />
      <Stat label="Low indication" value={low} icon={<ShieldCheck size={22} aria-hidden />} />
      <Stat label="Identity checks accepted" value={verified} icon={<UserCheck size={22} aria-hidden />} />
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
