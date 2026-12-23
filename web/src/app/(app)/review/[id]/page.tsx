import Link from "next/link";
import { ActionButton } from "@/components/api-form";
import { DemoBanner, ResearchNote, dt, Gauge, PageHeader, StatusBadge } from "@/components/ui";
import { loadCase } from "@/lib/server/review-data";

export const metadata = { title: "Case details" };
type Signal = { title: string; detail: string };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { c, user } = await loadCase(params);
  const a = c.analysis, i = c.identity;
  const subject = (a ?? i)!.user;
  const mine = c.assigneeId === user.id;
  const signals = a ? ((a.findings ?? []) as Signal[]) : ((i!.signals as { signals: Signal[] } | null)?.signals ?? []);
  return (<>
    <PageHeader eyebrow="Reviewer" title="Case Details" subtitle={a?.fileName ?? i!.label} actions={
      c.status !== "DECIDED" && (mine ? <Link className="btn-primary" href={`/review/${c.id}/decide`}>Record decision</Link> : <ActionButton url={`/api/review/${c.id}`} payload={{ action: "claim" }} label="Claim case" className="btn-primary" />)} />
    {(a ?? i)!.isDemo ? <DemoBanner /> : <ResearchNote />}
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="card lg:col-span-2"><h2 className="eyebrow mb-3">Evidence</h2>
        {a ? (a.media.purgedAt ? <p className="text-sm text-muted">File removed under retention policy.</p> : a.media.kind === "VIDEO" ? <video src={`/api/analyses/${a.id}/media`} controls className="w-full rounded-xl" /> : <img src={`/api/analyses/${a.id}/media`} alt="Submitted evidence" className="mx-auto max-h-96 rounded-xl" />)
          : !mine ? <p className="text-sm text-muted">Claim this case to view the biometric images.</p>
          : <div className="grid grid-cols-3 gap-3">{(["capture", "turn", "reference"] as const).map((w) => <figure key={w}>{(w === "capture" ? i!.captureKey : w === "turn" ? i!.turnKey : i!.referenceKey) ? <img src={`/api/identity/${i!.id}/image/${w}`} alt={w} className="rounded-xl" /> : <p className="text-sm text-muted">Deleted</p>}<figcaption className="mt-1 text-center text-xs capitalize text-muted">{w}</figcaption></figure>)}</div>}
      </section>
      <section className="card"><h2 className="eyebrow mb-3">Context</h2>
        <dl className="space-y-2 text-sm">
          <div><dt className="label">Submitted by</dt><dd>{subject.name}</dd></div>
          <div><dt className="label">Reason</dt><dd>{c.reason}</dd></div>
          {c.appealNote && <div><dt className="label">Appeal</dt><dd className="text-warn">{c.appealNote}</dd></div>}
          <div><dt className="label">Purpose</dt><dd>{a?.purpose || i?.consent?.purpose || "Not stated"}</dd></div>
          <div><dt className="label">Status</dt><dd><StatusBadge status={c.status} /> {c.assignee && <span className="text-muted">{c.assignee.name}</span>}</dd></div>
          {a && <div><dt className="label">Provenance</dt><dd className="break-all text-xs">{a.source} · {dt(a.createdAt)} · {a.model?.name} {a.model?.version}<br />SHA-256 {a.media.sha256}</dd></div>}
        </dl>
      </section>
    </div>
    <section className="card mt-4"><h2 className="eyebrow mb-3">Model signals</h2>
      <div className="flex flex-wrap items-center gap-6">{a?.score != null && <Gauge score={a.score} category={a.category!} size={130} />}<ul className="flex-1 space-y-2 text-sm">{signals.map((s) => <li key={s.title}><strong>{s.title}.</strong> <span className="text-muted">{s.detail}</span></li>)}</ul></div>
    </section>
    {c.decisions.length > 0 && <section className="card mt-4"><h2 className="eyebrow mb-2">Previous decisions</h2>{c.decisions.map((d) => <p key={d.id} className="mb-1 text-sm"><strong>{d.verdict.replaceAll("_", " ")}</strong> by {d.reviewer.name}, {dt(d.createdAt)}: {d.rationale}</p>)}</section>}
  </>);
}
