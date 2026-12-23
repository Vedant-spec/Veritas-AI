import { randomInt } from "node:crypto";
import { z } from "zod";
import { body, fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { getSettings } from "@/lib/server/settings";
import { audit } from "@/lib/server/audit";
import { requireVerified } from "@/lib/server/services/verification";
import { CONSENT_POLICY } from "@/lib/consent";

const schema = z.object({
  label: z.string().trim().min(2).max(80),
  purpose: z.string().trim().min(5, "Describe why you are verifying identity").max(300),
  agree: z.literal(true, "Consent is required to continue"),
});

export const POST = route({ limit: [10, 3600] }, async ({ req, user }) => {
  requireVerified(user);
  const input = await body(req, schema);
  if ((await db.identitySession.count({ where: { userId: user.id, status: { in: ["CAPTURE_PENDING", "REFERENCE_PENDING", "QUEUED", "PROCESSING"] } } })) >= 3) fail(429, "Finish or withdraw your open checks first");
  const s = await getSettings();
  const session = await db.identitySession.create({
    data: {
      userId: user.id, label: input.label, status: "CAPTURE_PENDING",
      challenge: randomInt(2) ? "left" : "right",
      purgeAfter: new Date(Date.now() + s.identityRetentionDays * 86_400_000),
      consent: { create: { policy: CONSENT_POLICY.version, purpose: input.purpose } },
    },
  });
  await audit({ actorId: user.id, action: "identity.consent_granted", target: session.id, meta: { policy: CONSENT_POLICY.version } });
  return { id: session.id };
});
