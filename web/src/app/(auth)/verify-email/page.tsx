import Link from "next/link";
import { ApiForm } from "@/components/api-form";

export const metadata = { title: "Confirm email" };
export default function VerifyEmail() {
  return (<>
    <h1 className="text-2xl font-bold">Confirm your email</h1>
    <p className="mb-6 text-sm text-muted">Press the button to finish confirming your address.</p>
    <ApiForm action="/api/auth/verify" submit="Confirm my email" hashField="token" fields={[]} />
    <p className="mt-4 text-sm"><Link className="text-cyan hover:underline" href="/dashboard">Go to the dashboard</Link></p>
  </>);
}
