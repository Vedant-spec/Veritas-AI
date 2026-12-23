"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export type Field = {
  name: string; label: string;
  type?: "text" | "email" | "password" | "number" | "textarea" | "select" | "checkbox";
  options?: [value: string, label: string][];
  defaultValue?: string | number | boolean; autoComplete?: string; required?: boolean; help?: string;
  /** Only show when another field has this value. */
  showIf?: [field: string, value: string];
};

type Props = {
  action: string; method?: "POST" | "PUT" | "PATCH"; fields: Field[]; submit: string;
  extra?: Record<string, unknown>; redirect?: string; success?: string; resetOnSuccess?: boolean;
  /** Send the URL fragment as this field (used for password-reset tokens). */
  hashField?: string; mfaRedirect?: string; danger?: boolean;
};

export async function send(url: string, method: string, payload?: unknown) {
  const res = await fetch(url, { method, headers: payload === undefined ? {} : { "Content-Type": "application/json" }, body: payload === undefined ? undefined : JSON.stringify(payload) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data;
}

export function ApiForm({ action, method = "POST", fields, submit, extra, redirect, success, resetOnSuccess, hashField, mfaRedirect, danger }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [values, setValues] = useState<Record<string, string | number | boolean>>(() =>
    Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? (f.type === "checkbox" ? false : f.type === "select" ? f.options![0][0] : "")])));
  const visible = fields.filter((f) => !f.showIf || values[f.showIf[0]] === f.showIf[1]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const payload: Record<string, unknown> = { ...extra };
      for (const f of visible) payload[f.name] = f.type === "number" ? Number(values[f.name]) : values[f.name];
      if (hashField) payload[hashField] = window.location.hash.slice(1);
      const data = await send(action, method, payload);
      if (data.mfaRequired && mfaRedirect) router.push(mfaRedirect);
      else {
        if (resetOnSuccess) (e.target as HTMLFormElement).reset();
        if (resetOnSuccess) setValues((v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fields.find((f) => f.name === k)?.type === "password" ? "" : x])));
        setMessage(data.message ?? success ?? "");
        if (redirect) router.push(redirect);
        router.refresh();
      }
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {visible.map((f) => {
        const id = `${action}-${f.name}`;
        const set = (v: string | boolean) => setValues((s) => ({ ...s, [f.name]: v }));
        const common = { id, name: f.name, required: f.required !== false, className: "input", value: String(values[f.name] ?? ""), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(e.target.value) };
        if (f.type === "checkbox") return (
          <label key={f.name} className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 size-4 accent-emerald" checked={!!values[f.name]} onChange={(e) => set(e.target.checked)} />
            <span>{f.label}</span>
          </label>
        );
        return (
          <div key={f.name}>
            <label htmlFor={id} className="label">{f.label}</label>
            {f.type === "textarea" ? <textarea {...common} rows={4} />
              : f.type === "select" ? <select {...common}>{f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              : <input {...common} type={f.type ?? "text"} autoComplete={f.autoComplete} />}
            {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
          </div>
        );
      })}
      {error && <p role="alert" className="text-sm text-crit">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald">{message}</p>}
      <button className={`${danger ? "btn-danger" : "btn-primary"} w-full`} disabled={busy}>{busy ? "Please wait…" : submit}</button>
    </form>
  );
}

export function ActionButton({ url, method = "POST", payload, label, confirm, redirect, className = "btn-ghost" }: { url: string; method?: string; payload?: unknown; label: string; confirm?: string; redirect?: string; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-col items-start">
      <button type="button" className={className} disabled={busy} onClick={async () => {
        if (confirm && !window.confirm(confirm)) return;
        setBusy(true); setError("");
        try { await send(url, method, payload); if (redirect) router.push(redirect); router.refresh(); }
        catch (e) { setError((e as Error).message); }
        setBusy(false);
      }}>{label}</button>
      {error && <span role="alert" className="mt-1 text-xs text-crit">{error}</span>}
    </span>
  );
}
