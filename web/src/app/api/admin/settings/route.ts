import { body, route } from "@/lib/server/api";
import { saveSettings, settingsSchema } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";

export const PUT = route({ roles: ["ADMIN"], limit: [20, 600] }, async ({ req, user }) => {
  const s = await body(req, settingsSchema);
  await saveSettings(s);
  await audit({ actorId: user.id, action: "admin.settings_updated", meta: s });
});
