import { route } from "@/lib/server/api";
import { ownedAnalysis } from "@/lib/server/services/analyses";
import { DISCLAIMER } from "@/lib/risk";

export const GET = route({ auth: "apikey", limit: [120, 600] }, async ({ params, user }) => {
  const a = await ownedAnalysis(params.id, user.id);
  return { id: a.id, status: a.status, progress: a.progress, fileName: a.fileName, score: a.score, category: a.category, demo: a.isDemo, findings: a.findings, provenance: a.provenance, limitations: a.limitations, disclaimer: DISCLAIMER, error: a.error };
});
