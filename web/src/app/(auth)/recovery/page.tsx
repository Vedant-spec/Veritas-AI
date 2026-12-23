import Link from "next/link";
import { ApiForm } from "@/components/api-form";

export const metadata = { title: "Account recovery" };
export default function Recovery() {
  return (<>
    <h1 className="text-2xl font-bold">Account recovery</h1>
    <p className="mb-6 text-sm text-muted">For a lost authenticator. Every recovery is recorded in the audit log.</p>
    <ApiForm action="/api/auth/recovery" submit="Recover account" fields={[
      { name: "email", label: "Account email", type: "email", autoComplete: "email" },
      { name: "method", label: "Recovery method", type: "select", options: [["recovery_code", "I have a recovery code"], ["admin", "Ask an administrator to help"]] },
      { name: "password", label: "Password", type: "password", autoComplete: "current-password", showIf: ["method", "recovery_code"] },
      { name: "code", label: "Recovery code", showIf: ["method", "recovery_code"] },
    ]} />
    <p className="mt-4 text-sm"><Link className="text-cyan hover:underline" href="/login">Back to sign in</Link></p>
  </>);
}
