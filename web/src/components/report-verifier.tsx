"use client";
import { useState } from "react";
import { send } from "./api-form";

type Result = { match: boolean; issuedAt?: string; score?: number; demo?: boolean };

export function ReportVerifier() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  async function check(file?: File) {
    setResult(null); setError("");
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return setError("That file is too large to be a VERITAS report.");
    try {
      const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      const sha256 = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      setResult((await send("/api/verify-report", "POST", { sha256 })) as Result);
    } catch (e) { setError((e as Error).message); }
  }
  return (<div className="space-y-3">
    <label className="label" htmlFor="pdf">Report PDF</label>
    <input id="pdf" type="file" accept="application/pdf" className="input" onChange={(e) => check(e.target.files?.[0])} />
    <p className="text-xs text-muted">The file stays on your device. Only its fingerprint is sent.</p>
    <div role="status">
      {result?.match && <p className="rounded-xl border border-emerald p-3 text-sm">Unaltered report issued by this system on {result.issuedAt!.slice(0, 10)}. Risk indication {result.score}/100{result.demo ? " (DEMO MODE score)" : ""}.</p>}
      {result && !result.match && <p className="rounded-xl border border-crit p-3 text-sm">No match. This file was changed, was not issued here, or its analysis has been deleted.</p>}
      {error && <p className="text-sm text-crit">{error}</p>}
    </div>
  </div>);
}
