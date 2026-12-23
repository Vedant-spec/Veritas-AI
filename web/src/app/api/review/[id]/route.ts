import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { claimCase, decideCase } from "@/lib/server/services/review";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("claim") }),
  z.object({ action: z.literal("decide"), verdict: z.enum(["NO_CONCERN", "CONCERN_CONFIRMED", "INCONCLUSIVE"]), rationale: z.string().trim().min(20, "Explain your reasoning (20+ characters)").max(2000) }),
]);

export const POST = route({ roles: ["REVIEWER"], limit: [60, 600] }, async ({ req, params, user }) => {
  const input = await body(req, schema);
  if (input.action === "claim") await claimCase(params.id, user.id);
  else await decideCase(params.id, user.id, input.verdict, input.rationale);
});
