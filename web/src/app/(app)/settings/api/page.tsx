import { requireUser } from "@/lib/server/page";
import { ApiKeys } from "@/components/api-keys";
import { SettingsTabs } from "@/components/settings-tabs";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/server/db";

export const metadata = { title: "API keys" };

export default async function Page() {
  const user = await requireUser();
  const keys = await db.apiKey.findMany({ where: { userId: user.id, revokedAt: null }, orderBy: { createdAt: "desc" } });
  return (<>
    <PageHeader eyebrow="Settings" title="API keys" subtitle="Let your own programs submit files and read results. See /openapi.json." />
    <SettingsTabs current="api" />
    <section className="card max-w-lg"><ApiKeys keys={keys.map((k) => ({ id: k.id, name: k.name, prefix: k.prefix, lastUsed: k.lastUsedAt ? `last used ${k.lastUsedAt.toISOString().slice(0, 10)}` : "never used" }))} /></section>
  </>);
}
