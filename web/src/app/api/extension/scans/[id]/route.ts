import { route } from "@/lib/server/api";
import { ownedAnalysis } from "@/lib/server/services/analyses";

export const GET = route({ auth: "extension" }, async ({ params, user }) => {
  const a = await ownedAnalysis(params.id, user.id);
  return { id: a.id, status: a.status, stage: a.stage, progress: a.progress, error: a.error, score: a.score, category: a.category, isDemo: a.isDemo, findings: a.findings };
});
