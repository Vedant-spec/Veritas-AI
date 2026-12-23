import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { CameraCapture } from "@/components/identity-steps";
import { loadIdentity } from "@/lib/server/identity-data";
import { identityHref } from "@/lib/identity";

export const metadata = { title: "Live capture" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const s = await loadIdentity(params);
  if (s.status !== "CAPTURE_PENDING") redirect(identityHref(s));
  return (<>
    <PageHeader eyebrow="Step 2 of 3" title="Live Face Capture" subtitle="Face the camera in even lighting, centred in the oval, without glasses glare." />
    <p className="mb-4 rounded-xl border border-warn/50 bg-warn/10 p-3 text-sm text-warn">Two photos are taken for a basic head-turn check. It is not a validated liveness test: a replayed video or a real-time deepfake can pass it.</p>
    <CameraCapture id={s.id} direction={s.challenge ?? "left"} />
  </>);
}
