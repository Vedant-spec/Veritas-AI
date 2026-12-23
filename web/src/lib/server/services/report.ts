import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { CATEGORY_LABEL, DEMO_NOTICE, DISCLAIMER, RESEARCH_NOTICE } from "@/lib/risk";
import { mediaVerdict } from "@/lib/verdict";
import type { ownedAnalysis } from "./analyses";

type A = Awaited<ReturnType<typeof ownedAnalysis>>;
type Finding = { title: string; detail: string };

// Standard PDF fonts only cover WinAnsi; anything else is replaced rather than crashing the export.
const clean = (s: string) => s.replace(/[^\x20-\x7e\xa0-\xff]/g, "?");

export async function buildReport(a: A, sections: Set<string>) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page: PDFPage = doc.addPage([595, 842]);
  let y = 790;
  const write = (text: string, size = 10, f: PDFFont = font, color = rgb(0.1, 0.15, 0.18)) => {
    let line = "";
    const flush = () => {
      if (y < 60) { page = doc.addPage([595, 842]); y = 790; }
      page.drawText(line, { x: 50, y, size, font: f, color });
      y -= size * 1.5;
      line = "";
    };
    for (const word of clean(text).split(/\s+/).flatMap((w) => w.match(/.{1,60}/g) ?? [])) {
      const next = line ? `${line} ${word}` : word;
      if (f.widthOfTextAtSize(next, size) > 495 && line) { flush(); line = word; } else line = next;
    }
    if (line) flush();
  };
  const heading = (t: string) => { y -= 10; write(t, 13, bold, rgb(0, 0.45, 0.36)); };

  write("VERITAS AI - Risk Analysis Report", 18, bold);
  write("Detect. Verify. Stay Secure.", 10, font, rgb(0.3, 0.4, 0.45));
  y -= 6;
  if (a.isDemo) write(DEMO_NOTICE, 11, bold, rgb(0.75, 0.1, 0.1));
  else write(RESEARCH_NOTICE, 10, bold, rgb(0.6, 0.35, 0));
  if (sections.has("summary")) {
    heading("Summary");
    write(`File: ${a.fileName}`);
    write(`Analysis ID: ${a.id}`);
    write(`Completed (UTC): ${a.completedAt?.toISOString() ?? "-"}`);
    write(`SHA-256: ${a.media.sha256}`);
    const answer = mediaVerdict(a.category!, a.isDemo);
    write(`Answer: ${answer.title}. ${answer.detail}`, 12, bold);
    write(`Risk indication: ${a.score}/100 - ${a.category ? CATEGORY_LABEL[a.category] : "-"}`, 12, bold);
    write(`Model: ${a.model?.name ?? "-"} ${a.model?.version ?? ""} (${a.model?.mode ?? "-"})`);
  }
  if (sections.has("findings")) {
    heading("Findings");
    for (const f of (a.findings ?? []) as Finding[]) write(`- ${f.title}: ${f.detail}`);
  }
  if (sections.has("checks")) {
    heading("File checks");
    for (const c of (a.fileChecks ?? []) as { name: string; value: string }[]) write(`${c.name}: ${c.value}`);
  }
  if (sections.has("review")) {
    heading("Human review");
    const d = a.reviewCase?.decisions[0];
    write(d ? `${d.verdict.replaceAll("_", " ")} - ${d.rationale}` : "No human decision has been recorded.");
  }
  const origin = a.provenance as { credentials: { detail: string }; hints: Finding[] } | null;
  if (sections.has("checks") && origin) {
    heading("File origin");
    write(`Content Credentials: ${origin.credentials.detail}`);
    for (const h of origin.hints) write(`- ${h.title}: ${h.detail}`);
  }
  // Limitations and the disclaimer are always included, whatever sections are chosen.
  heading("Limitations");
  for (const l of (a.limitations ?? []) as string[]) write(`- ${l}`);
  write(DISCLAIMER, 10, bold);
  write("To confirm this PDF has not been altered, upload it on the VERITAS AI /verify-report page.", 9);
  return Buffer.from(await doc.save());
}
