import { route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";

export const GET = route({ limit: [3, 3600] }, async ({ user }) => {
  const data = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      id: true, email: true, name: true, role: true, createdAt: true,
      analyses: { select: { id: true, fileName: true, source: true, purpose: true, status: true, score: true, category: true, isDemo: true, createdAt: true } },
      identities: { select: { id: true, label: true, status: true, createdAt: true, consent: true } },
      notifications: { select: { title: true, body: true, createdAt: true } },
    },
  });
  await audit({ actorId: user.id, action: "privacy.export", target: user.id });
  return new Response(JSON.stringify(data, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="veritas-data-export.json"', "Cache-Control": "no-store" } });
});
