import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { getSettings } from "@/lib/server/settings";
import { ApiForm } from "@/components/api-form";
import { SettingsTabs } from "@/components/settings-tabs";
import { dt, PageHeader, StatusBadge, Table } from "@/components/ui";

export const metadata = { title: "Privacy and data" };

export default async function Page() {
  const user = await requireUser();
  const [s, consents, files] = await Promise.all([
    getSettings(),
    db.consent.findMany({ where: { identity: { userId: user.id } }, include: { identity: true }, orderBy: { grantedAt: "desc" }, take: 20 }),
    db.mediaFile.count({ where: { ownerId: user.id, purgedAt: null } }),
  ]);
  return (<>
    <PageHeader eyebrow="Settings" title="Privacy and Data Management" />
    <SettingsTabs current="privacy" />
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card"><h2 className="eyebrow mb-3">Retention</h2><ul className="space-y-2 text-sm"><li>Uploaded media is deleted after <strong>{s.retentionDays} days</strong>.</li><li>Identity images are deleted within <strong>{s.identityRetentionDays} days</strong>, or sooner when accepted or withdrawn.</li><li>You currently have <strong>{files}</strong> stored file(s).</li></ul></section>
      <section className="card"><h2 className="eyebrow mb-3">Data access</h2><p className="mb-3 text-sm text-muted">Download your account data as JSON.</p><a href="/api/account/export" className="btn-ghost">Download my data</a></section>
      <section className="card lg:col-span-2"><h2 className="eyebrow mb-2">Consent history</h2>{!consents.length ? <p className="text-sm text-muted">No identity consents recorded.</p> : <Table head={["Check", "Purpose", "Granted", "Status"]}>{consents.map((c) => <tr key={c.id}><td>{c.identity.label}</td><td>{c.purpose}</td><td className="text-xs text-muted">{dt(c.grantedAt)}</td><td><StatusBadge status={c.withdrawnAt ? "WITHDRAWN" : "ACTIVE"} /></td></tr>)}</Table>}</section>
      <section className="card border-crit/40 lg:col-span-2"><h2 className="mb-1 font-bold text-crit">Delete account</h2><p className="mb-3 text-sm text-muted">Permanently removes your files, analyses and identity checks. Audit entries are retained. This cannot be undone.</p><div className="max-w-sm"><ApiForm action="/api/account/delete" submit="Permanently delete my account" danger redirect="/login" fields={[{ name: "password", label: "Confirm with your password", type: "password", autoComplete: "current-password" }]} /></div></section>
    </div>
  </>);
}
