import Link from "next/link";
import { ImageIcon, Video } from "lucide-react";
import type { Prisma, RiskCategory } from "@prisma/client";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { dt, Empty, PageHeader, Pager, RiskBadge, Table } from "@/components/ui";

export const metadata = { title: "Analysis history" };
const SIZE = 15;

export default async function History({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; page?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const category = ["LOW", "NEEDS_REVIEW", "HIGH"].includes(sp.category ?? "") ? (sp.category as RiskCategory) : undefined;
  const where: Prisma.AnalysisWhereInput = { userId: user.id, category, fileName: sp.q ? { contains: sp.q.slice(0, 100), mode: "insensitive" } : undefined };
  const [rows, total] = await Promise.all([
    db.analysis.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { media: true } }),
    db.analysis.count({ where }),
  ]);
  return (<>
    <PageHeader eyebrow="Records" title="Analysis History" subtitle="Files are deleted on the date shown; reports remain until you delete them." />
    <form className="mb-4 flex flex-wrap gap-2" role="search">
      <input name="q" defaultValue={sp.q} placeholder="Search file name" aria-label="Search file name" className="input max-w-xs" />
      <select name="category" defaultValue={sp.category} aria-label="Risk category" className="input w-48"><option value="">All categories</option><option value="LOW">Low indication</option><option value="NEEDS_REVIEW">Needs review</option><option value="HIGH">High indication</option></select>
      <button className="btn-ghost">Filter</button>
    </form>
    <div className="card">
      {!rows.length ? <Empty title="Nothing found" hint="Try another filter, or run a new analysis." href="/detect" action="New analysis" /> : (
        <Table head={["Date / item", "Type", "Result", "File kept until", "Action"]}>{rows.map((a) => (
          <tr key={a.id}>
            <td><div className="flex items-center gap-3"><span className={`icon-tile !size-10 ${a.media.kind === "VIDEO" ? "accent-violet" : "accent-cyan"}`}>{a.media.kind === "VIDEO" ? <Video size={18} aria-hidden /> : <ImageIcon size={18} aria-hidden />}</span><div className="min-w-0"><p className="max-w-xs truncate font-medium">{a.fileName}</p><p className="whitespace-nowrap text-xs text-muted">{dt(a.createdAt)}</p></div></div></td>
            <td>{a.media.kind === "VIDEO" ? "Video" : "Image"}</td>
            <td><RiskBadge category={a.category} status={a.status} />{a.isDemo && a.category && <span className="ml-1 text-xs text-warn">demo</span>}</td>
            <td className="text-xs text-muted">{a.media.purgedAt ? "Deleted" : a.media.purgeAfter.toISOString().slice(0, 10)}</td>
            <td><Link className="btn-ghost !min-h-9 !px-4" href={a.status === "COMPLETED" ? `/analyses/${a.id}` : `/analyses/${a.id}/progress`}>View</Link></td>
          </tr>
        ))}</Table>
      )}
      <Pager page={page} pages={Math.ceil(total / SIZE)} params={{ q: sp.q, category: sp.category }} />
    </div>
  </>);
}
