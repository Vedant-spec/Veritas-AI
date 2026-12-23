import Link from "next/link";
import { VerdictBanner } from "@/components/verdict";
import { mediaVerdict } from "@/lib/verdict";
import { ProvenancePanel } from "@/components/provenance";
import { SharePanel } from "@/components/share-panel";
import { db } from "@/lib/server/db";
import type { Provenance } from "@/lib/server/ai-client";
import { ApiForm, ActionButton } from "@/components/api-form";
import { AnalysisTabs } from "@/components/analysis-tabs";
import { DemoBanner, ResearchNote, Gauge, PageHeader, RiskBadge, StatusBadge } from "@/components/ui";
import { loadAnalysis } from "@/lib/server/page-data";
import { DISCLAIMER } from "@/lib/risk";

export const metadata = { title: "Detection result" };
type Finding = { title: string; detail: string; severity: string };

export default async function Result({ params }: { params: Promise<{ id: string }> }) {
  const a = await loadAnalysis(params);
  const earlier = await db.analysis.findFirst({ where: { userId: a.userId, id: { not: a.id }, status: "COMPLETED", createdAt: { lt: a.createdAt }, media: { sha256: a.media.sha256 } }, orderBy: { createdAt: "desc" }, select: { id: true, createdAt: true } });
  const links = await db.shareLink.findMany({ where: { analysisId: a.id, revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  const findings = (a.findings ?? []) as Finding[];
  const c = a.reviewCase;
  const decision = c?.status === "DECIDED" ? c.decisions[0] : undefined;
  const canRequest = !c || (c.status === "DECIDED" && !c.appealNote);
  return (<>
    <PageHeader eyebrow="Report" title="Detection Result" subtitle={a.fileName} actions={<ActionButton url={`/api/analyses/${a.id}`} method="DELETE" label="Delete" className="btn-danger" confirm="Permanently delete this analysis and its file? This cannot be undone." redirect="/history" />} />
    <AnalysisTabs id={a.id} current="" />
    <VerdictBanner verdict={mediaVerdict(a.category!, a.isDemo, (a.provenance as unknown as Provenance | null)?.credentials.declares_ai)} />
    {a.isDemo ? <DemoBanner /> : <ResearchNote />}
    {earlier && <p className="mb-4 rounded-xl border border-line bg-card p-3 text-sm">You checked this exact file before, on {earlier.createdAt.toLocaleDateString("en-GB", { dateStyle: "medium" })}. <Link className="text-cyan underline" href={`/analyses/${earlier.id}`}>Open that result</Link></p>}
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="card flex flex-col items-center text-center">
        <h2 className="eyebrow mb-4 self-start">Risk indication</h2>
        <Gauge score={a.score!} category={a.category!} />
        <div className="mt-3"><RiskBadge category={a.category} /></div>
        <p className="mt-4 text-xs text-muted">{DISCLAIMER}</p>
      </section>
      <section className="card lg:col-span-2">
        <h2 className="eyebrow mb-3">Key findings and explanation</h2>
        <ul className="space-y-3">{findings.map((f, i) => <li key={i} className={`border-l-2 pl-3 ${f.severity === "critical" ? "border-crit" : f.severity === "warning" ? "border-warn" : "border-emerald"}`}><p className="font-semibold">{f.title}</p><p className="text-sm text-muted">{f.detail}</p></li>)}</ul>
        <h3 className="mt-5 font-semibold">Recommended next step</h3>
        <p className="text-sm text-muted">Verify the source independently (original publisher, direct contact with the person shown) before acting on or sharing this content.</p>
      </section>
    </div>
    {a.provenance && <ProvenancePanel data={a.provenance as unknown as Provenance} />}
    <section className="card mt-4">
      <h2 className="eyebrow mb-3">Share a read-only link</h2>
      <SharePanel analysisId={a.id} links={links.map((l) => ({ id: l.id, expires: l.expiresAt.toISOString().slice(0, 10), views: l.views }))} />
    </section>
    <section className="card mt-4">
      <h2 className="eyebrow mb-3">Human review</h2>
      {c ? <p className="flex items-center gap-2 text-sm">Case status: <StatusBadge status={c.status} /></p> : <p className="text-sm text-muted">No review requested.</p>}
      {decision && <p className="mt-2 text-sm"><strong>{decision.verdict.replaceAll("_", " ")}:</strong> {decision.rationale}</p>}
      {canRequest && <div className="mt-4 max-w-lg"><ApiForm action={`/api/analyses/${a.id}/review`} submit={c ? "Appeal this decision" : "Request human review"} success="Sent to the review queue." fields={[{ name: "note", label: c ? "Why do you disagree?" : "What should the reviewer check?", type: "textarea" }]} /></div>}
    </section>
  </>);
}
