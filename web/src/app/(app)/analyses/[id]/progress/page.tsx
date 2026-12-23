import { PageHeader } from "@/components/ui";
import { Progress } from "@/components/progress";
import { loadAnalysis } from "@/lib/server/page-data";

export const metadata = { title: "Analysis progress" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const a = await loadAnalysis(params, false);
  return (<>
    <PageHeader eyebrow="Detection" title="Analysis Progress" subtitle={a.fileName} />
    <Progress id={a.id} initial={{ status: a.status, stage: a.stage, progress: a.progress, error: a.error }} />
  </>);
}
