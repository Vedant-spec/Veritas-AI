import { ActionButton } from "@/components/api-form";
import { AutoRefresh } from "@/components/identity-steps";
import { DemoBanner, PageHeader, StatusBadge } from "@/components/ui";
import { loadIdentity } from "@/lib/server/identity-data";

export const metadata = { title: "Verification result" };
type Signals = { signals: { title: string; detail: string }[]; limitations: string[] };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const s = await loadIdentity(params);
  const signals = s.signals as Signals | null;
  const d = s.reviewCase?.status === "DECIDED" ? s.reviewCase.decisions[0] : undefined;
  const pending = s.status === "QUEUED" || s.status === "PROCESSING";
  return (<>
    <PageHeader eyebrow="Identity" title="Identity Verification Result" subtitle={s.label} actions={s.status !== "WITHDRAWN" && <ActionButton url={`/api/identity/${s.id}`} method="DELETE" label="Withdraw consent" className="btn-danger" confirm="Withdraw consent and permanently delete both images?" />} />
    <AutoRefresh active={pending} />
    {s.isDemo && signals && <DemoBanner />}
    <div className="grid gap-4 md:grid-cols-3">
      <section className="card"><h2 className="eyebrow mb-3">Status</h2><StatusBadge status={s.status} /><p className="mt-3 text-sm text-muted">{pending ? "Comparing images…" : s.status === "NEEDS_REVIEW" ? "Waiting for a human reviewer." : s.status === "VERIFIED" ? "A reviewer accepted this check. This is not legal identity verification." : s.status === "WITHDRAWN" ? "Images were deleted." : ""}</p></section>
      <section className="card"><h2 className="eyebrow mb-3">Face similarity</h2><p className="text-3xl font-bold">{s.similarity == null ? "Not measured" : `${s.similarity}/100`}</p>{s.isDemo && s.similarity != null && <p className="text-xs text-warn">Synthetic demo value</p>}{!s.isDemo && s.similarity != null && <p className="text-xs text-muted">Model similarity. No pass mark is validated: a reviewer decides.</p>}</section>
      <section className="card"><h2 className="eyebrow mb-3">Head-turn check</h2><p className="text-lg font-semibold">{s.liveness === "passed" ? "Passed" : s.liveness === "failed" ? "Failed" : "Not performed"}</p></section>
    </div>
    {signals && <section className="card mt-4"><h2 className="eyebrow mb-3">Signals and uncertainty</h2><ul className="space-y-2 text-sm">{signals.signals.map((x) => <li key={x.title}><strong>{x.title}.</strong> <span className="text-muted">{x.detail}</span></li>)}</ul><ul className="mt-3 list-disc pl-5 text-xs text-muted">{signals.limitations.map((l) => <li key={l}>{l}</li>)}</ul></section>}
    {d && <section className="card mt-4"><h2 className="eyebrow mb-2">Reviewer decision</h2><p className="text-sm">{d.rationale}</p></section>}
  </>);
}
