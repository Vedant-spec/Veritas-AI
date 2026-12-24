import Link from "next/link";
import { AlertTriangle, ArrowRight, History, ImageIcon, Puzzle, ScanSearch, ShieldCheck, Sparkles, UserCheck, Video } from "lucide-react";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { dailyCounts } from "@/lib/server/stats";
import { dt, Empty, RiskBadge, Stat } from "@/components/ui";
import { ActivityChart, RiskDonut } from "@/components/charts";
import { Scanner } from "@/components/scanner";

export const metadata = { title: "Dashboard" };

const ACTIONS = [
  ["/detect/image", "Check an image", "Swapped faces and AI-made pictures", ImageIcon, "accent-cyan"],
  ["/detect/video", "Check a video", "Sampled frame by frame", Video, "accent-violet"],
  ["/identity/new", "Verify a person", "Live photo, head turn and reference", UserCheck, "accent-pink"],
] as const;
const STEPS = [
  ["/detect/image", "Check your first image", "Upload a photo you are allowed to check and get a plain answer.", "Upload an image", ImageIcon, "accent-cyan"],
  ["/identity/new", "Verify a person", "Give consent, take two camera photos and add a reference picture.", "Start a check", UserCheck, "accent-pink"],
  ["/extension", "Add the browser extension", "Right-click any picture on a web page to check it.", "Get the extension", Puzzle, "accent-emerald"],
] as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const [groups, verified, identityTotal, recent, activity] = await Promise.all([
    db.analysis.groupBy({ by: ["category"], where: { userId: user.id, status: "COMPLETED" }, _count: true }),
    db.identitySession.count({ where: { userId: user.id, status: "VERIFIED" } }),
    db.identitySession.count({ where: { userId: user.id } }),
    db.analysis.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 6, include: { media: { select: { kind: true } } } }),
    dailyCounts(14, user.id),
  ]);
  const n = (c: string) => groups.find((g) => g.category === c)?._count ?? 0;
  const [low, review, high] = [n("LOW"), n("NEEDS_REVIEW"), n("HIGH")];
  // A first-time user gets a guide instead of a page of zeros and empty charts.
  const isNew = !recent.length && !identityTotal;

  return (<>
    {(await searchParams).denied && <p role="alert" className="mb-4 rounded-xl border border-crit/50 p-3 text-sm text-crit">You do not have access to that area.</p>}

    <section className="hero mb-5">
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0">
          <p className="eyebrow">Overview</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Welcome back, <span className="gradient-text">{user.name.split(" ")[0]}</span></h1>
          <p className="mt-3 max-w-lg text-muted">Check a photo, a video or a person. You get a plain answer, and a reviewer can look again.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/detect" className="btn-primary"><Sparkles size={17} aria-hidden /> Start a new check</Link>
            <Link href="/history" className="btn-ghost"><History size={17} aria-hidden /> View history</Link>
          </div>
        </div>
        <Scanner className="mr-6 hidden h-52 shrink-0 xl:block" />
      </div>
    </section>

    <ul className="mb-5 grid gap-4 md:grid-cols-3">
      {ACTIONS.map(([href, title, hint, Icon, accent]) => (
        <li key={href}>
          <Link href={href} className={`card card-accent card-hover group flex h-full items-center gap-4 !p-5 ${accent}`}>
            <span className="icon-tile !size-14"><Icon size={26} aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block font-display text-lg font-bold">{title}</span><span className="block text-sm text-muted">{hint}</span></span>
            <ArrowRight size={20} aria-hidden className="shrink-0 text-[var(--a)] transition group-hover:translate-x-1" />
          </Link>
        </li>
      ))}
    </ul>

    {isNew ? (
      <section className="card">
        <h2 className="text-xl font-bold">Start here</h2>
        <p className="mt-1 text-sm text-muted">Your results and charts appear on this page after your first check.</p>
        <ol className="mt-5 grid gap-4 lg:grid-cols-3">
          {STEPS.map(([href, title, text, action, Icon, accent], i) => (
            <li key={href}>
              <div className={`card card-accent flex h-full flex-col ${accent}`}>
                <div className="flex items-center justify-between"><span className="icon-tile"><Icon size={22} aria-hidden /></span><span aria-hidden className="accent-text font-display text-4xl font-extrabold">{i + 1}</span></div>
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mb-4 mt-1 text-sm text-muted">{text}</p>
                <Link href={href} className="btn-ghost mt-auto">{action}</Link>
              </div>
            </li>
          ))}
        </ol>
      </section>
    ) : (<>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat accent="accent-sky" label="Completed scans" value={low + review + high} icon={<ScanSearch size={22} aria-hidden />} />
        <Stat accent="accent-amber" label="Flagged" value={review + high} hint="Needs review or high indication" icon={<AlertTriangle size={22} aria-hidden />} />
        <Stat accent="accent-emerald" label="Low indication" value={low} icon={<ShieldCheck size={22} aria-hidden />} />
        <Stat accent="accent-pink" label="Identity checks accepted" value={verified} icon={<UserCheck size={22} aria-hidden />} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <section className="card lg:col-span-3"><h2 className="eyebrow mb-3">Scans, last 14 days</h2><ActivityChart data={activity} label="Scans" /></section>
        <section className="card lg:col-span-2"><h2 className="eyebrow mb-4">Risk overview</h2><RiskDonut low={low} review={review} high={high} /></section>
      </div>
      <section className="card mt-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="eyebrow">Recent activity</h2>
          <Link href="/history" className="text-sm font-semibold text-cyan underline underline-offset-4">See all</Link>
        </div>
        {!recent.length ? <Empty title="No analyses yet" hint="Upload an image or video to get your first report." href="/detect" action="Start" /> : (
          <ul className="divide-y divide-line">{recent.map((a) => (
            <li key={a.id}>
              <Link href={a.status === "COMPLETED" ? `/analyses/${a.id}` : `/analyses/${a.id}/progress`} className="flex flex-wrap items-center gap-3 rounded-xl py-3 text-sm transition hover:bg-sky/10 sm:px-2">
                <span className={`icon-tile !size-9 !rounded-xl ${a.media.kind === "VIDEO" ? "accent-violet" : "accent-cyan"}`}>{a.media.kind === "VIDEO" ? <Video size={16} aria-hidden /> : <ImageIcon size={16} aria-hidden />}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{a.fileName}</span>
                <span className="text-xs text-muted">{dt(a.createdAt)}</span>
                <RiskBadge category={a.category} status={a.status} />
              </Link>
            </li>
          ))}</ul>
        )}
      </section>
    </>)}

    {!isNew && (
      <section className="card card-accent card-hover accent-emerald mt-4 flex flex-wrap items-center gap-4">
        <span className="icon-tile !size-14"><Puzzle size={26} aria-hidden /></span>
        <div className="min-w-48 flex-1"><h2 className="font-bold">Scan anywhere with the browser extension</h2><p className="text-sm text-muted">Right-click any image on a web page and check it with VERITAS AI.</p></div>
        <Link href="/extension" className="btn-primary">Add extension</Link>
      </section>
    )}
  </>);
}
