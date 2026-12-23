import { redirect } from "next/navigation";
import { ApiForm } from "@/components/api-form";
import { PageHeader } from "@/components/ui";
import { loadCase } from "@/lib/server/review-data";

export const metadata = { title: "Manual review" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { c, user } = await loadCase(params);
  if (c.assigneeId !== user.id || c.status === "DECIDED") redirect(`/review/${c.id}`);
  return (<>
    <PageHeader eyebrow="Reviewer" title="Manual Review and Decision" subtitle={c.analysis?.fileName ?? c.identity!.label} />
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="card lg:col-span-2"><ApiForm action={`/api/review/${c.id}`} extra={{ action: "decide" }} submit="Record decision" redirect="/review/history" fields={[
        { name: "verdict", label: "Your independent assessment", type: "select", options: [["INCONCLUSIVE", "Inconclusive / escalate"], ["NO_CONCERN", c.identity ? "No mismatch found (accept check)" : "No manipulation concern found"], ["CONCERN_CONFIRMED", c.identity ? "Mismatch or fraud concern (reject)" : "Manipulation concern confirmed"]] },
        { name: "rationale", label: "Rationale (visible to the requester)", type: "textarea" },
      ]} /></section>
      <aside className="card text-sm text-muted"><h2 className="eyebrow mb-3">Reviewer guidance</h2><ul className="list-disc space-y-2 pl-4"><li>Form your own view before weighing the model score.</li><li>Scores can be wrong for unusual lighting, compression or under-represented groups.</li><li>If the evidence is insufficient, choose inconclusive.</li><li>Decisions are permanent and audited. The requester may appeal once.</li></ul></aside>
    </div>
  </>);
}
