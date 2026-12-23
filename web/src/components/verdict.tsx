import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import type { Tone, Verdict } from "@/lib/verdict";

const STYLE: Record<Tone, [string, typeof CheckCircle2]> = {
  good: ["border-emerald text-emerald", CheckCircle2], warn: ["border-warn text-warn", AlertTriangle],
  bad: ["border-crit text-crit", XCircle], idle: ["border-line text-muted", HelpCircle],
};

export function VerdictBanner({ verdict }: { verdict: Verdict }) {
  const [style, Icon] = STYLE[verdict.tone];
  return (
    <section className={`card mb-4 flex items-center gap-4 !border-2 ${style}`} aria-label="Answer">
      <Icon size={44} aria-hidden className="shrink-0" />
      <div><h2 className="text-2xl font-bold">{verdict.title}</h2><p className="text-sm text-muted">{verdict.detail}</p></div>
    </section>
  );
}

export function CheckList({ items }: { items: (Verdict & { question: string })[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((i) => {
        const [style, Icon] = STYLE[i.tone];
        return (
          <li key={i.question} className={`card border-l-4 ${style}`}>
            <p className="text-sm text-muted">{i.question}</p>
            <p className="mt-1 flex items-center gap-2 text-lg font-bold"><Icon size={20} aria-hidden /> {i.title}</p>
            <p className="mt-1 text-sm text-muted">{i.detail}</p>
          </li>
        );
      })}
    </ul>
  );
}
