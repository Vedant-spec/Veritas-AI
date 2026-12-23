import { route } from "@/lib/server/api";
import { createAnalysis } from "@/lib/server/services/analyses";
import { requireVerified } from "@/lib/server/services/verification";

export const POST = route({ auth: "apikey", limit: [30, 600] }, async ({ req, user }) => {
  requireVerified(user);
  const form = await req.formData();
  const a = await createAnalysis(user.id, form.get("file"), { source: "api", purpose: String(form.get("purpose") ?? ""), consent: form.get("consent") === "true", families: ["image", "video"] });
  return { id: a.id, status: a.status };
});
