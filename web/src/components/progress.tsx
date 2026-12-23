"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ActionButton } from "./api-form";

const STAGES = [["integrity", "File integrity and quality checks"], ["signals", "Visual signals being evaluated"], ["combine", "Detector outputs being combined"], ["report", "Preparing explainable report"]];
type State = { status: string; stage: string; progress: number; error: string | null };

export function Progress({ id, initial }: { id: string; initial: State }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const running = s.status === "QUEUED" || s.status === "PROCESSING";

  useEffect(() => {
    if (s.status === "COMPLETED") router.replace(`/analyses/${id}`);
    if (!running) return;
    const t = setInterval(async () => {
      const res = await fetch(`/api/analyses/${id}`).catch(() => null);
      if (res?.ok) setS(await res.json());
    }, 1200);
    return () => clearInterval(t);
  }, [id, router, running, s.status]);

  const at = STAGES.findIndex(([k]) => k === s.stage);
  return (
    <div className="card p-8">
      <h2 className="text-xl font-bold" aria-live="polite">{running ? "Analysing your media…" : s.status === "COMPLETED" ? "Analysis complete" : s.status === "CANCELLED" ? "Analysis cancelled" : "Analysis failed"}</h2>
      <div role="progressbar" aria-label="Analysis progress" aria-valuenow={s.progress} aria-valuemin={0} aria-valuemax={100} className="mt-5 h-3 overflow-hidden rounded-full bg-bg2">
        <div className="h-full rounded-full bg-gradient-to-r from-emerald to-cyan transition-all duration-700" style={{ width: `${s.progress}%` }} />
      </div>
      <ul className="mt-6 space-y-3 text-sm">{STAGES.map(([k, label], i) => <li key={k} className={i <= at || s.stage === "done" ? "text-emerald" : "text-muted"}>{i < at || s.stage === "done" ? "✓" : i === at ? "●" : "○"} {label}</li>)}</ul>
      {s.status === "QUEUED" && <p className="mt-4 text-sm text-muted">Waiting for the analysis worker.</p>}
      {s.error && <p role="alert" className="mt-4 text-sm text-crit">{s.error}</p>}
      <div className="mt-6 flex gap-2">
        {running ? <ActionButton url={`/api/analyses/${id}`} method="PATCH" label="Cancel analysis" className="btn-danger" confirm="Cancel this analysis?" redirect="/history" /> : <Link className="btn-ghost" href="/detect">Start another</Link>}
      </div>
    </div>
  );
}
