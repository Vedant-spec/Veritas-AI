import { Badge } from "./ui";
import type { Provenance } from "@/lib/server/ai-client";

const STATUS = {
  trusted: ["good", "Verified signature"], valid: ["good", "Intact signature"], invalid: ["bad", "Failed validation"],
  absent: ["idle", "None found"], unreadable: ["warn", "Unreadable"], not_checked: ["warn", "Not checked"],
} as const;

export function ProvenancePanel({ data }: { data: Provenance }) {
  const c = data.credentials;
  const [tone, label] = STATUS[c.status];
  return (
    <section className="card mt-4">
      <h2 className="eyebrow mb-1">File origin</h2>
      <p className="mb-3 text-xs text-muted">Read from the file itself. This works without a detection model, but metadata can be removed or forged, and it cannot show that a file is genuine.</p>
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">Content Credentials (C2PA) <Badge tone={tone}>{label}</Badge></p>
      <p className="text-sm text-muted">{c.detail}</p>
      {c.signer && <p className="text-sm">Signed by {c.signer}{c.tool ? `, made with ${c.tool}` : ""}</p>}
      <ul className="mt-3 space-y-2">{data.hints.map((h) => <li key={h.title} className={`border-l-2 pl-3 ${h.severity === "critical" ? "border-crit" : h.severity === "warning" ? "border-warn" : "border-emerald"}`}><p className="font-semibold">{h.title}</p><p className="text-sm text-muted">{h.detail}</p></li>)}</ul>
      {data.metadata.length > 0 && <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">{data.metadata.map((m, i) => <div key={i} className="contents"><dt className="text-muted">{m.name}</dt><dd className="break-all">{m.value}</dd></div>)}</dl>}
    </section>
  );
}
