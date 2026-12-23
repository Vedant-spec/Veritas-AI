import { AnalysisTabs } from "@/components/analysis-tabs";
import { DemoBanner, ResearchNote, dt, PageHeader, RiskBadge, Table } from "@/components/ui";
import { loadAnalysis } from "@/lib/server/page-data";
import { DISCLAIMER } from "@/lib/risk";

export const metadata = { title: "Detailed report" };

export default async function Report({ params }: { params: Promise<{ id: string }> }) {
  const a = await loadAnalysis(params);
  const rows: [string, React.ReactNode][] = [
    ["File", a.fileName], ["SHA-256", <code key="h" className="break-all text-xs">{a.media.sha256}</code>], ["Type / size", `${a.media.mime}, ${(a.media.size / 1024).toFixed(0)} KB`],
    ["Submitted", `${dt(a.createdAt)} via ${a.source}`], ["Completed", a.completedAt ? dt(a.completedAt) : "-"], ["Model", `${a.model?.name} ${a.model?.version} (${a.model?.mode})`],
    ["Risk score", <span key="s" className="flex items-center gap-2">{a.score}/100 <RiskBadge category={a.category} /></span>],
    ["Model confidence", a.confidence == null ? "Not provided" : `${Math.round(a.confidence * 100)}%`],
    ["File deleted on", a.media.purgedAt ? `Deleted ${dt(a.media.purgedAt)}` : dt(a.media.purgeAfter)],
  ];
  return (<>
    <PageHeader eyebrow="Report" title="Detailed Risk Analysis Report" subtitle={a.fileName} />
    <AnalysisTabs id={a.id} current="report" />
    {a.isDemo ? <DemoBanner /> : <ResearchNote />}
    <section className="card"><h2 className="eyebrow mb-2">Provenance and model output</h2><dl>{rows.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-line/60 py-2.5 text-sm sm:grid-cols-4"><dt className="text-muted">{k}</dt><dd className="sm:col-span-3">{v}</dd></div>)}</dl></section>
    <section className="card mt-4"><h2 className="eyebrow mb-2">File checks (measured)</h2><Table head={["Check", "Value"]}>{((a.fileChecks ?? []) as { name: string; value: string }[]).map((c) => <tr key={c.name}><td>{c.name}</td><td>{c.value}</td></tr>)}</Table></section>
    <section className="card mt-4"><h2 className="eyebrow mb-2">Uncertainty and limitations</h2><ul className="list-disc space-y-1 pl-5 text-sm text-muted">{((a.limitations ?? []) as string[]).map((l) => <li key={l}>{l}</li>)}</ul><p className="mt-3 text-sm font-semibold">{DISCLAIMER}</p></section>
  </>);
}
