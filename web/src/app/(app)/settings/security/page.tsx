import { requireUser } from "@/lib/server/page";
import { currentSession } from "@/lib/server/session";
import { db } from "@/lib/server/db";
import { ActionButton, ApiForm } from "@/components/api-form";
import { MfaPanel, PairingCode } from "@/components/security-panels";
import { SettingsTabs } from "@/components/settings-tabs";
import { Badge, dt, PageHeader, Table } from "@/components/ui";

export const metadata = { title: "Security" };

export default async function Page({ searchParams }: { searchParams: Promise<{ mfa?: string }> }) {
  const user = await requireUser();
  const current = (await currentSession())!.sessionId;
  const sessions = await db.session.findMany({ where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: "desc" }, take: 20 });
  return (<>
    <PageHeader eyebrow="Settings" title="Security Settings" />
    <SettingsTabs current="security" />
    {(await searchParams).mfa && !user.mfaEnabled && <p role="alert" className="mb-4 rounded-xl border border-warn/50 bg-warn/10 p-3 text-sm text-warn">Your role requires MFA. Set it up to open staff screens.</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card"><h2 className="eyebrow mb-3">Multi-factor authentication</h2><MfaPanel enabled={user.mfaEnabled} /></section>
      <section className="card"><h2 className="eyebrow mb-3">Change password</h2><ApiForm action="/api/account/password" submit="Change password" success="Password changed. Other sessions were signed out." resetOnSuccess fields={[{ name: "current", label: "Current password", type: "password", autoComplete: "current-password" }, { name: "password", label: "New password", type: "password", autoComplete: "new-password" }]} /></section>
      <section className="card lg:col-span-2">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="eyebrow">Active sessions and devices</h2><ActionButton url="/api/account/sessions" method="DELETE" payload={{}} label="Sign out all others" className="btn-danger" /></div>
        <Table head={["Device", "Type", "Last active", "Action"]}>{sessions.map((s) => <tr key={s.id}><td className="max-w-xs truncate">{s.userAgent || "Unknown device"}</td><td>{s.kind === "WEB" ? "Web" : "Extension"}</td><td className="text-xs text-muted">{dt(s.lastSeenAt)}</td><td>{s.id === current ? <Badge tone="good">This device</Badge> : <ActionButton url="/api/account/sessions" method="DELETE" payload={{ id: s.id }} label="Revoke" />}</td></tr>)}</Table>
      </section>
      <section className="card"><h2 className="eyebrow mb-3">Browser extension</h2><PairingCode /></section>
    </div>
  </>);
}
