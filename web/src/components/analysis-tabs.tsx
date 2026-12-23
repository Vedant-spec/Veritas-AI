import Link from "next/link";

export function AnalysisTabs({ id, current }: { id: string; current: "" | "report" | "evidence" | "export" }) {
  return (
    <nav aria-label="Analysis sections" className="mb-5 flex flex-wrap gap-2">
      {([["", "Result"], ["report", "Detailed report"], ["evidence", "Evidence"], ["export", "Export"]] as const).map(([k, label]) => (
        <Link key={k} href={`/analyses/${id}${k ? `/${k}` : ""}`} aria-current={current === k ? "page" : undefined} className={`btn-ghost ${current === k ? "!border-emerald bg-emerald/15 text-emerald" : ""}`}>{label}</Link>
      ))}
    </nav>
  );
}
