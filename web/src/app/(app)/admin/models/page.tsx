import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { Badge, dt, Empty, PageHeader, Stat, Table } from "@/components/ui";

export const metadata = { title: "AI model monitoring" };

export default async function Page() {
  await requireUser(["ADMIN"]);
  const [models, stats, failed, total, decisions] = await Promise.all([
    db.aiModel.findMany({ orderBy: { firstSeen: "desc" } }),
    db.analysis.groupBy({ by: ["modelId"], where: { status: "COMPLETED" }, _count: true, _avg: { score: true } }),
    db.analysis.count({ where: { status: "FAILED" } }), db.analysis.count(),
    db.reviewDecision.findMany({ where: { case: { analysisId: { not: null } }, verdict: { not: "INCONCLUSIVE" } }, include: { case: { include: { analysis: { select: { category: true } } } } } }),
  ]);
  const disagreements = decisions.filter((d) => (d.verdict === "NO_CONCERN" && d.case.analysis?.category === "HIGH") || (d.verdict === "CONCERN_CONFIRMED" && d.case.analysis?.category === "LOW")).length;
  return (<>
    <PageHeader eyebrow="Administration" title="AI Model Monitoring" subtitle="Versions seen in production traffic, error rates and reviewer disagreement." />
    <div className="grid gap-4 sm:grid-cols-3"><Stat label="Failure rate" value={total ? `${((failed / total) * 100).toFixed(1)}%` : "0%"} /><Stat label="Reviewer disagreements" value={disagreements} hint={`of ${decisions.length} conclusive reviews`} /><Stat label="Model versions" value={models.length} /></div>
    <div className="card mt-4">{!models.length ? <Empty title="No model has produced a result yet" /> : (
      <Table head={["Model", "Mode", "First seen", "Results", "Mean score"]}>{models.map((m) => { const s = stats.find((x) => x.modelId === m.id); return <tr key={m.id}><td>{m.name} <span className="text-muted">{m.version}</span></td><td><Badge tone={m.mode === "production" ? "good" : "warn"}>{m.mode}</Badge></td><td className="text-xs text-muted">{dt(m.firstSeen)}</td><td>{s?._count ?? 0}</td><td>{s?._avg.score?.toFixed(1) ?? "-"}</td></tr>; })}</Table>
    )}</div>
    <p className="card mt-4 text-sm text-muted">Accuracy, false positive rate and drift need a labelled evaluation set, which does not exist yet. They are intentionally not shown.</p>
  </>);
}
