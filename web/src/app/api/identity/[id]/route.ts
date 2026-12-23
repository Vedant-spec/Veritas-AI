import { fail, route } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { putObject, deleteObject } from "@/lib/server/storage";
import { readUpload, sanitizeImage, purgeBiometrics } from "@/lib/server/services/media";
import { audit } from "@/lib/server/audit";

async function owned(id: string, userId: string) {
  return (await db.identitySession.findFirst({ where: { id, userId }, include: { consent: true } })) ?? fail(404, "Session not found");
}

export const GET = route({}, async ({ params, user }) => ({ status: (await owned(params.id, user.id)).status }));

/** Upload the straight photo, the turned-head photo, then the reference. Order is enforced by status. */
export const PUT = route({ limit: [20, 600] }, async ({ req, params, user }) => {
  const s = await owned(params.id, user.id);
  if (!s.consent || s.consent.withdrawnAt) fail(403, "Consent is required");
  const form = await req.formData();
  const step = form.get("step");
  const allowed =
    step === "capture" ? s.status === "CAPTURE_PENDING" :
    step === "turn" ? s.status === "CAPTURE_PENDING" && Boolean(s.captureKey) :
    step === "reference" ? s.status === "REFERENCE_PENDING" : false;
  if (!allowed) fail(409, "That step is not available now");
  const up = await readUpload(form.get("file"), ["image"]);
  const key = await putObject(await sanitizeImage(up.data));
  const [old, data] =
    step === "capture" ? [s.captureKey, { captureKey: key }] :
    step === "turn" ? [s.turnKey, { turnKey: key, status: "REFERENCE_PENDING" as const }] :
    [s.referenceKey, { referenceKey: key, status: "QUEUED" as const }];
  if (old) await deleteObject(old);
  await db.identitySession.update({ where: { id: s.id }, data });
  await audit({ actorId: user.id, action: `identity.${step}_uploaded`, target: s.id });
});

/** Withdraw consent: biometric images are deleted immediately and processing stops. */
export const DELETE = route({}, async ({ params, user }) => {
  const s = await owned(params.id, user.id);
  await db.identitySession.update({ where: { id: s.id }, data: { status: "WITHDRAWN" } });
  await db.consent.update({ where: { identityId: s.id }, data: { withdrawnAt: new Date() } });
  await purgeBiometrics(s.id);
  await db.reviewCase.deleteMany({ where: { identityId: s.id, status: { not: "DECIDED" } } });
  await audit({ actorId: user.id, action: "identity.consent_withdrawn", target: s.id });
});
