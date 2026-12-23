import { PageHeader } from "@/components/ui";
import { CONSENT_POLICY } from "@/lib/consent";
import { ConsentForm } from "@/components/consent-form";

export const metadata = { title: "Consent" };

export default function Page() {
  return (<>
    <PageHeader eyebrow="Step 1 of 3" title="Consent and Privacy Permission" subtitle={`Policy version ${CONSENT_POLICY.version}`} />
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card"><h2 className="eyebrow mb-3">What happens to your data</h2><ul className="space-y-3 text-sm">{CONSENT_POLICY.points.map((p) => <li key={p} className="border-l-2 border-emerald pl-3">{p}</li>)}</ul></section>
      <section className="card"><ConsentForm /></section>
    </div>
  </>);
}
