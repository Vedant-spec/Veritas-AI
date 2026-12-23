import Link from "next/link";
import { ApiForm } from "@/components/api-form";

export const metadata = { title: "Reset password" };
export default function Reset() {
  return (<>
    <h1 className="text-2xl font-bold">Set a new password</h1>
    <p className="mb-6 text-sm text-muted">The link works once and expires after 30 minutes. All sessions will be signed out.</p>
    <ApiForm action="/api/auth/reset" submit="Update password" hashField="token" redirect="/login" fields={[{ name: "password", label: "New password", type: "password", autoComplete: "new-password", help: "At least 12 characters." }]} />
    <p className="mt-4 text-sm"><Link className="text-cyan hover:underline" href="/forgot-password">Request a new link</Link></p>
  </>);
}
