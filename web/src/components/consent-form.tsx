"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "./api-form";

export function ConsentForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError("");
      const f = new FormData(e.currentTarget);
      try {
        const { id } = await send("/api/identity", "POST", { label: f.get("label"), purpose: f.get("purpose"), agree: f.get("agree") === "on" });
        router.push(`/identity/${id}/capture`);
      } catch (err) { setError((err as Error).message); setBusy(false); }
    }}>
      <div><label className="label" htmlFor="label">Name for this check</label><input id="label" name="label" className="input" required minLength={2} maxLength={80} /></div>
      <div><label className="label" htmlFor="purpose">Purpose</label><textarea id="purpose" name="purpose" className="input" rows={3} required minLength={5} maxLength={300} /></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="agree" required className="mt-1 size-4 accent-emerald" />I have read the points and give my specific, informed consent.</label>
      {error && <p role="alert" className="text-sm text-crit">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>I consent, continue</button>
    </form>
  );
}
