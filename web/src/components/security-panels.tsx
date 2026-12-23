"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "./api-form";

export function MfaPanel({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");

  async function run(e: React.FormEvent<HTMLFormElement>, action: "start" | "confirm" | "disable") {
    e.preventDefault();
    setError("");
    const form = e.currentTarget;
    try {
      const data = await send("/api/account/mfa", "POST", { action, ...Object.fromEntries(new FormData(form)) });
      form.reset();
      if (action === "start") setSetup(data);
      else { setSetup(null); setCodes(data.recoveryCodes ?? null); router.refresh(); }
    } catch (err) { setError((err as Error).message); }
  }

  const input = (name: string, label: string, type = "text") => <div><label className="label" htmlFor={`mfa-${name}`}>{label}</label><input id={`mfa-${name}`} name={name} type={type} className="input" required autoComplete={name === "code" ? "one-time-code" : "current-password"} /></div>;

  return (
    <div className="space-y-4">
      <p className="text-sm">MFA is <strong className={enabled ? "text-emerald" : "text-warn"}>{enabled ? "enabled" : "off"}</strong>.</p>
      {codes && <div role="status" className="rounded-xl border border-warn/50 p-3 text-sm"><p className="font-semibold text-warn">Save these recovery codes now. They are shown once.</p><ul className="mt-2 grid grid-cols-2 gap-1 font-mono">{codes.map((c) => <li key={c}>{c}</li>)}</ul></div>}
      {error && <p role="alert" className="text-sm text-crit">{error}</p>}
      {enabled ? (
        <form onSubmit={(e) => run(e, "disable")} className="space-y-3">{input("password", "Password", "password")}{input("code", "Authenticator code")}<button className="btn-danger">Turn off MFA</button></form>
      ) : setup ? (
        <form onSubmit={(e) => run(e, "confirm")} className="space-y-3">
          <img src={setup.qr} alt="QR code for your authenticator app" className="rounded-xl bg-white p-1" />
          <p className="text-xs text-muted">Or enter this key manually: <code className="break-all text-ink">{setup.secret}</code></p>
          {input("code", "6-digit code from the app")}<button className="btn-primary">Confirm and enable</button>
        </form>
      ) : (
        <form onSubmit={(e) => run(e, "start")} className="space-y-3">{input("password", "Confirm your password", "password")}<button className="btn-primary">Set up MFA</button></form>
      )}
    </div>
  );
}

export function PairingCode() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Generate a one-time code and type it into the VERITAS AI browser extension. Your password never enters the extension.</p>
      <button type="button" className="btn-primary" onClick={async () => { setError(""); try { setCode((await send("/api/account/extension-code", "POST")).code); } catch (e) { setError((e as Error).message); } }}>Generate connect code</button>
      {code && <p role="status" className="rounded-xl border border-emerald/50 p-3 text-center font-mono text-2xl tracking-[0.3em] text-emerald">{code}<span className="mt-1 block text-xs tracking-normal text-muted">Valid for 5 minutes, single use</span></p>}
      {error && <p role="alert" className="text-sm text-crit">{error}</p>}
    </div>
  );
}
