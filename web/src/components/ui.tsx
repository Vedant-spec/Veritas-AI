import Link from "next/link";
import { ScanSearch } from "lucide-react";
import { CATEGORY_LABEL, DEMO_NOTICE, type Category, RESEARCH_NOTICE } from "@/lib/risk";

export function Logo({ size = 36, word = true }: { size?: number; word?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" width={size} height={size} alt="" className="drop-shadow-[0_0_10px_rgb(0_240_195/0.45)]" />
      {word && <span className="font-bold tracking-wide">VERITAS <span className="text-emerald">AI</span></span>}
    </span>
  );
}

export function PageHeader({ title, subtitle, eyebrow, actions }: { title: string; subtitle?: string; eyebrow?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-3xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

const TONE = { good: "border-emerald/60 text-emerald bg-emerald/15", warn: "border-warn/60 text-warn bg-warn/15", bad: "border-crit/60 text-crit bg-crit/15", idle: "border-line text-muted bg-sky/10" };
export type Tone = keyof typeof TONE;
export const Badge = ({ tone = "idle", children }: { tone?: Tone; children: React.ReactNode }) => (
  <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[tone]}`}>{children}</span>
);

export const categoryTone = (c: Category | null): Tone => (c === "HIGH" ? "bad" : c === "NEEDS_REVIEW" ? "warn" : c === "LOW" ? "good" : "idle");
export const RiskBadge = ({ category, status }: { category: Category | null; status?: string }) =>
  category ? <Badge tone={categoryTone(category)}>{CATEGORY_LABEL[category]}</Badge> : <Badge>{statusLabel(status ?? "pending")}</Badge>;

export const statusLabel = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replaceAll("_", " ");
export const statusTone = (s: string): Tone =>
  ["COMPLETED", "VERIFIED", "DECIDED", "ACTIVE"].includes(s) ? "good" : ["FAILED", "NOT_VERIFIED", "SUSPENDED"].includes(s) ? "bad" : ["NEEDS_REVIEW", "APPEALED", "QUEUED", "PROCESSING", "ASSIGNED", "OPEN"].includes(s) ? "warn" : "idle";
export const StatusBadge = ({ status }: { status: string }) => <Badge tone={statusTone(status)}>{statusLabel(status)}</Badge>;

export const DemoBanner = () => <p role="note" className="mb-4 rounded-xl border border-warn/50 bg-warn/10 px-4 py-3 text-sm font-medium text-warn">{DEMO_NOTICE}</p>;

export function Gauge({ score, category, size = 180 }: { score: number; category: Category; size?: number }) {
  const color = category === "HIGH" ? "var(--color-crit)" : category === "NEEDS_REVIEW" ? "var(--color-warn)" : "var(--color-emerald)";
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Risk indication ${score} out of 100, ${CATEGORY_LABEL[category]}`}>
      <circle cx="60" cy="60" r="50" fill="none" stroke="rgb(145 174 182 / 0.15)" strokeWidth="10" />
      <circle className="gauge-arc" cx="60" cy="60" r="50" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray={`${score} 100`} transform="rotate(-90 60 60)" style={{ filter: `drop-shadow(0 0 5px ${color})` }} />
      <text x="60" y="62" textAnchor="middle" fill="var(--color-ink)" fontSize="30" fontWeight="700">{score}</text>
      <text x="60" y="80" textAnchor="middle" fill="var(--color-muted)" fontSize="11">/ 100</text>
    </svg>
  );
}

export const Stat = ({ label, value, hint, icon, accent = "accent-emerald" }: { label: string; value: React.ReactNode; hint?: string; icon?: React.ReactNode; accent?: string }) => (
  <div className={`card card-accent card-hover flex items-start justify-between gap-3 ${accent}`}>
    <div>
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="accent-text mt-2 font-display text-4xl font-extrabold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
    {icon && <span className="icon-tile">{icon}</span>}
  </div>
);

export const Empty = ({ title, hint, href, action }: { title: string; hint?: string; href?: string; action?: string }) => (
  <div className="py-12 text-center">
    <span className="icon-tile accent-sky mx-auto mb-4 !size-14"><ScanSearch size={26} aria-hidden /></span>
    <p className="font-semibold">{title}</p>
    {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    {href && <Link href={href} className="btn-primary mt-4">{action}</Link>}
  </div>
);

export const Table = ({ head, children }: { head: string[]; children: React.ReactNode }) => (
  <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={head.join(", ")}><table className="table"><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
);

export function Pager({ page, pages, params }: { page: number; pages: number; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => `?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(params).filter(([, v]) => v)) as Record<string, string>), page: String(p) })}`;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-end gap-3 text-sm">
      {page > 1 && <Link className="btn-ghost" href={href(page - 1)}>Previous</Link>}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages && <Link className="btn-ghost" href={href(page + 1)}>Next</Link>}
    </nav>
  );
}

export const dt = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ") + " UTC";

export function ResearchNote() {
  return <p role="note" className="mb-4 rounded-xl border border-cyan/40 bg-cyan/5 p-3 text-sm">{RESEARCH_NOTICE}</p>;
}
