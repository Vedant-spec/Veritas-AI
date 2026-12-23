import { route } from "@/lib/server/api";
import { requireVerified } from "@/lib/server/services/verification";
import { createAnalysis } from "@/lib/server/services/analyses";

export const POST = route({ limit: [20, 600] }, async ({ req, user }) => {
  requireVerified(user);
  const form = await req.formData();
  const kind = form.get("kind") === "video" ? "video" : "image";
  const a = await createAnalysis(user.id, form.get("file"), { source: "web", purpose: String(form.get("purpose") ?? ""), consent: form.get("consent") === "true", families: [kind] });
  return { id: a.id };
});
