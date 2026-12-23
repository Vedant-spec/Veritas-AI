"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "./api-form";

export function ApiKeys({ keys }: { keys: { id: string; name: string; prefix: string; lastUsed: string }[] }) {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      const r = (await send("/api/account/api-keys", "POST", Object.fromEntries(new FormData(form)))) as { key: string };
      setKey(r.key); setError(""); form.reset(); router.refresh();
    } catch (x) { setError((x as Error).message); }
  }
  return (<div className="space-y-4 text-sm">
    <form onSubmit={create} className="space-y-3">
      <div><label className="label" htmlFor="name">Key name</label><input id="name" name="name" className="input" maxLength={60} required /></div>
      <div><label className="label" htmlFor="password">Your password</label><input id="password" name="password" type="password" className="input" autoComplete="current-password" required /></div>
      <button className="btn-primary">Create key</button>
    </form>
    {key && <p className="rounded-xl border border-emerald p-3">Copy this now, it is shown once:<br /><code className="break-all text-cyan">{key}</code></p>}
    {error && <p role="alert" className="text-crit">{error}</p>}
    <ul className="space-y-2">{keys.map((k) => <li key={k.id} className="flex flex-wrap items-center gap-3"><span><strong>{k.name}</strong> <code>{k.prefix}…</code> <span className="text-muted">{k.lastUsed}</span></span><button type="button" className="btn-danger" onClick={() => send("/api/account/api-keys", "DELETE", { id: k.id }).then(() => router.refresh()).catch((x: Error) => setError(x.message))}>Revoke</button></li>)}</ul>
  </div>);
}
