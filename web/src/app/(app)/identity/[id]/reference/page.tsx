import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { ReferenceUpload } from "@/components/identity-steps";
import { loadIdentity } from "@/lib/server/identity-data";
import { identityHref } from "@/lib/identity";

export const metadata = { title: "Reference comparison" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const s = await loadIdentity(params);
  if (s.status !== "REFERENCE_PENDING") redirect(identityHref(s));
  return (<>
    <PageHeader eyebrow="Step 3 of 3" title="Reference Image / ID Comparison" subtitle="Upload only what is needed. Cover ID numbers and other details that are not required for a face comparison." />
    <div className="grid gap-4 sm:grid-cols-2">
      <figure className="card"><img src={`/api/identity/${s.id}/image/capture`} alt="Your live capture" className="rounded-xl" /><figcaption className="mt-2 text-center text-xs text-muted">Your capture</figcaption></figure>
      <div className="card"><ReferenceUpload id={s.id} /></div>
    </div>
  </>);
}
