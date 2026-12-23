import { AnalysisTabs } from "@/components/analysis-tabs";
import { DemoBanner, ResearchNote, Empty, PageHeader } from "@/components/ui";
import { Evidence } from "@/components/evidence";
import { loadAnalysis } from "@/lib/server/page-data";

export const metadata = { title: "Evidence" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const a = await loadAnalysis(params);
  return (<>
    <PageHeader eyebrow="Report" title="Evidence Viewer" subtitle={a.fileName} />
    <AnalysisTabs id={a.id} current="evidence" />
    {a.isDemo ? <DemoBanner /> : <ResearchNote />}
    {a.media.purgedAt ? <div className="card"><Empty title="Evidence removed" hint="The file was deleted under the retention policy. The report is kept." /></div>
      : <Evidence id={a.id} video={a.media.kind === "VIDEO"} demo={a.isDemo} frames={a.frames.map((f) => ({ index: f.index, timestampMs: f.timestampMs, score: f.score }))} />}
  </>);
}
