import { route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { createAnalysis } from "@/lib/server/services/analyses";

export const GET = route({ auth: "extension" }, async ({ user }) => ({
  scans: await db.analysis.findMany({ where: { userId: user.id, source: "extension" }, orderBy: { createdAt: "desc" }, take: 25, select: { id: true, fileName: true, status: true, score: true, category: true, isDemo: true, createdAt: true } }),
}));

export const POST = route({ auth: "extension", limit: [20, 600] }, async ({ req, user }) => {
  const form = await req.formData();
  const a = await createAnalysis(user.id, form.get("file"), { source: "extension", purpose: "Browser extension check", consent: form.get("consent") === "true", families: ["image"] });
  return { id: a.id };
});
