import Link from "next/link";
import { ApiForm } from "@/components/api-form";

export const metadata = { title: "Verification" };
export default function Mfa() {
  return (<>
    <h1 className="text-2xl font-bold">Two-step verification</h1>
    <p className="mb-6 text-sm text-muted">Enter the 6-digit code from your authenticator app, or a recovery code.</p>
    <ApiForm action="/api/auth/mfa" submit="Verify" redirect="/dashboard" fields={[{ name: "code", label: "Verification code", autoComplete: "one-time-code" }]} />
    <p className="mt-4 flex justify-between text-sm"><Link className="text-cyan hover:underline" href="/login">Start again</Link><Link className="text-cyan hover:underline" href="/recovery">Account recovery</Link></p>
  </>);
}
