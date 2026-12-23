"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "./api-form";

export function SharePanel({ analysisId, links }: { analysisId: string; links: { id: string; expires: string; views: number }[] }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [days, setDays] = useState(7);
  const [error, setError] = useState("");
  const api = `/api/analyses/${analysisId}/share`;
  const run = (p: Promise<unknown>) => p.then(() => { setError(""); router.refresh(); }).catch((e: Error) => setError(e.message));
  return (<div className="space-y-3 text-sm">
    <p className="text-muted">Anyone with the link sees the score, findings and file origin. They do not see the file, your name or your notes.</p>
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="days">Expires after</label>
      <select id="days" className="input !w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[1, 7, 30].map((d) => <option key={d} value={d}>{d} day{d > 1 ? "s" : ""}</option>)}</select>
      <button type="button" className="btn-primary" onClick={() => run(send(api, "POST", { days }).then((r) => setUrl((r as { url: string }).url)))}>Create link</button>
    </div>
    {url && <p className="rounded-xl border border-emerald p-3">Copy this now, it is shown once:<br /><code className="break-all text-cyan">{url}</code></p>}
    {error && <p role="alert" className="text-crit">{error}</p>}
    {links.map((l) => <p key={l.id} className="flex flex-wrap items-center gap-3">Link expiring {l.expires}, opened {l.views} time{l.views === 1 ? "" : "s"}<button type="button" className="btn-danger" onClick={() => run(send(api, "DELETE", { id: l.id }))}>Revoke</button></p>)}
  </div>);
}
