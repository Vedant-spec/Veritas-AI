import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";

// Takes only the fingerprint; the PDF itself never leaves the visitor's browser.
export const POST = route({ auth: "none", limit: [30, 600] }, async ({ req }) => {
  const { sha256 } = await body(req, z.object({ sha256: z.string().regex(/^[a-f0-9]{64}$/) }));
  const r = await db.reportIssue.findUnique({ where: { sha256 }, include: { analysis: { select: { score: true, isDemo: true } } } });
  return r ? { match: true, issuedAt: r.createdAt.toISOString(), score: r.analysis.score, demo: r.analysis.isDemo } : { match: false };
});
