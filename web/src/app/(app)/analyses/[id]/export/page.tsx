import { AnalysisTabs } from "@/components/analysis-tabs";
import { DemoBanner, ResearchNote, PageHeader } from "@/components/ui";
import { ExportForm } from "@/components/export-form";
import { loadAnalysis } from "@/lib/server/page-data";

export const metadata = { title: "Export report" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const a = await loadAnalysis(params);
  return (<>
    <PageHeader eyebrow="Report" title="Report Export" subtitle={a.fileName} />
    <AnalysisTabs id={a.id} current="export" />
    {a.isDemo ? <DemoBanner /> : <ResearchNote />}
    <ExportForm id={a.id} />
  </>);
}
