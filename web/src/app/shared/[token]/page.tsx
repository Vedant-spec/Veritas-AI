import { notFound } from "next/navigation";
import { Badge, DemoBanner, ResearchNote, Gauge, Logo, RiskBadge } from "@/components/ui";
import { VerdictBanner } from "@/components/verdict";
import { mediaVerdict } from "@/lib/verdict";
import { ProvenancePanel } from "@/components/provenance";
import { db } from "@/lib/server/db";
import { sha256 } from "@/lib/server/crypto";
import { DISCLAIMER } from "@/lib/risk";
import type { Provenance } from "@/lib/server/ai-client";

export const metadata = { title: "Shared result", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Shared({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await db.shareLink.findFirst({ where: { tokenHash: sha256(token), revokedAt: null, expiresAt: { gt: new Date() } }, include: { analysis: true } });
  if (!link) notFound();
  await db.shareLink.update({ where: { id: link.id }, data: { views: { increment: 1 } } });
  const a = link.analysis;
  return (
    <main id="main" className="mx-auto max-w-3xl p-5">
      <Logo />
      <h1 className="mt-6 text-2xl font-bold">Shared analysis result</h1>
      <p className="mb-4 text-sm text-muted">Read-only. Available until {link.expiresAt.toISOString().slice(0, 10)}. <Badge>{a.fileName}</Badge></p>
      {a.isDemo ? <DemoBanner /> : <ResearchNote />}
      <VerdictBanner verdict={mediaVerdict(a.category!, a.isDemo, (a.provenance as unknown as Provenance | null)?.credentials.declares_ai)} />
      <section className="card flex flex-col items-center gap-3 text-center">
        <Gauge score={a.score!} category={a.category!} /><RiskBadge category={a.category} />
        <p className="text-xs text-muted">{DISCLAIMER}</p>
      </section>
      <section className="card mt-4"><h2 className="eyebrow mb-3">Findings</h2><ul className="space-y-3">{(a.findings as { title: string; detail: string }[]).map((f) => <li key={f.title}><p className="font-semibold">{f.title}</p><p className="text-sm text-muted">{f.detail}</p></li>)}</ul></section>
      {a.provenance && <ProvenancePanel data={a.provenance as unknown as Provenance} />}
    </main>
  );
}
