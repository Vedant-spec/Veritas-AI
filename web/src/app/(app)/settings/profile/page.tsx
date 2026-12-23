import { requireUser } from "@/lib/server/page";
import { ActionButton, ApiForm } from "@/components/api-form";
import { SettingsTabs } from "@/components/settings-tabs";
import { Badge, PageHeader } from "@/components/ui";

export const metadata = { title: "Profile" };

export default async function Page() {
  const user = await requireUser();
  return (<>
    <PageHeader eyebrow="Settings" title="User Profile" />
    <SettingsTabs current="profile" />
    <section className="card max-w-lg">
      <dl className="mb-4 text-sm"><dt className="label">Email address</dt><dd>{user.email} {user.emailVerifiedAt ? <Badge tone="good">Confirmed</Badge> : <><Badge tone="warn">Not confirmed</Badge> <ActionButton url="/api/account/verify-email" label="Send confirmation link" /></>}</dd><dt className="label mt-3">Member since</dt><dd>{user.createdAt.toISOString().slice(0, 10)}</dd></dl>
      <ApiForm action="/api/account/profile" method="PATCH" submit="Save profile" success="Saved." fields={[{ name: "name", label: "Full name", defaultValue: user.name }]} />
    </section>
  </>);
}
