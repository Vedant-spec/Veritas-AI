import { ActionButton } from "@/components/api-form";
import { AutoRefresh } from "@/components/identity-steps";
import { DemoBanner, PageHeader, StatusBadge } from "@/components/ui";
import { CheckList, VerdictBanner } from "@/components/verdict";
import { identityChecks } from "@/lib/verdict";
import { loadIdentity } from "@/lib/server/identity-data";

export const metadata = { title: "Verification result" };
type Signals = { signals: { title: string; detail: string }[]; limitations: string[]; photos?: { capture: number; reference: number } | null };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const s = await loadIdentity(params);
  const signals = s.signals as Signals | null;
  const d = s.reviewCase?.status === "DECIDED" ? s.reviewCase.decisions[0] : undefined;
  const pending = s.status === "QUEUED" || s.status === "PROCESSING";
  const result = signals ? identityChecks({ similarity: s.similarity, liveness: s.liveness, photos: signals.photos, isDemo: s.isDemo }) : null;
  return (<>
    <PageHeader eyebrow="Identity" title="Identity Verification Result" subtitle={s.label} actions={s.status !== "WITHDRAWN" && <ActionButton url={`/api/identity/${s.id}`} method="DELETE" label="Withdraw consent" className="btn-danger" confirm="Withdraw consent and permanently delete both images?" />} />
    <AutoRefresh active={pending} />
    {s.isDemo && signals && <DemoBanner />}
    <section className="card mb-4 flex flex-wrap items-center gap-3">
      <StatusBadge status={s.status} />
      <p className="text-sm text-muted">{pending ? "Comparing images…" : s.status === "NEEDS_REVIEW" ? "Waiting for a human reviewer to make the final decision." : s.status === "VERIFIED" ? "A reviewer accepted this check. This is not legal identity verification." : s.status === "WITHDRAWN" ? "Images were deleted." : ""}</p>
    </section>
    {result && s.status !== "WITHDRAWN" && <>
      <VerdictBanner verdict={result.overall} />
      <CheckList items={result.items} />
    </>}
    {signals && <details className="card mt-4">
      <summary className="cursor-pointer font-semibold">Technical details and limits</summary>
      <ul className="mt-3 space-y-2 text-sm">{signals.signals.map((x) => <li key={x.title}><strong>{x.title}.</strong> <span className="text-muted">{x.detail}</span></li>)}</ul>
      <ul className="mt-3 list-disc pl-5 text-xs text-muted">{signals.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
    </details>}
    {d && <section className="card mt-4"><h2 className="eyebrow mb-2">Reviewer decision</h2><p className="text-sm">{d.rationale}</p></section>}
  </>);
}
