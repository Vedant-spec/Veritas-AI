import { route } from "@/lib/server/api";
import { ownedAnalysis } from "@/lib/server/services/analyses";
import { fail } from "@/lib/server/api";
import { buildReport } from "@/lib/server/services/report";
import { db } from "@/lib/server/db";
import { sha256 } from "@/lib/server/crypto";
import { audit } from "@/lib/server/audit";

export const GET = route({ limit: [20, 600] }, async ({ req, params, user }) => {
  const a = await ownedAnalysis(params.id, user.id);
  if (a.status !== "COMPLETED") fail(409, "Analysis is not complete");
  const chosen = req.nextUrl.searchParams.getAll("sections");
  const sections = new Set(chosen.length ? chosen : ["summary", "findings", "checks", "review"]);
  const pdf = await buildReport(a, sections);
  await db.reportIssue.create({ data: { analysisId: a.id, sha256: sha256(pdf) } });
  await audit({ actorId: user.id, action: "report.export", target: a.id });
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="veritas-report-${a.id}.pdf"`, "Cache-Control": "no-store" } });
});
