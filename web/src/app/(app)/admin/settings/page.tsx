import { requireUser } from "@/lib/server/page";
import { getSettings } from "@/lib/server/settings";
import { ApiForm, type Field } from "@/components/api-form";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "System settings" };

export default async function Page() {
  await requireUser(["ADMIN"]);
  const s = await getSettings();
  const num = (name: keyof typeof s, label: string): Field => ({ name, label, type: "number", defaultValue: s[name] as number });
  return (<>
    <PageHeader eyebrow="Administration" title="System Settings" subtitle="Retention, upload limits, risk thresholds and policies. Changes are audited." />
    <section className="card max-w-lg"><ApiForm action="/api/admin/settings" method="PUT" submit="Save settings" success="Saved." fields={[
      num("retentionDays", "Media retention (days)"), num("identityRetentionDays", "Identity image retention (days)"), num("maxImageMb", "Maximum image size (MB)"), num("maxVideoMb", "Maximum video size (MB)"),
      num("reviewThreshold", "Needs-review threshold (score)"), num("highThreshold", "High-indication threshold (score)"), { name: "registrationOpen", label: "Allow public registration", type: "checkbox", defaultValue: s.registrationOpen },
    ]} /></section>
  </>);
}
