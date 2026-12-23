import Link from "next/link";
import { ApiForm } from "@/components/api-form";

export const metadata = { title: "Forgot password" };
export default function Forgot() {
  return (<>
    <h1 className="text-2xl font-bold">Forgot password</h1>
    <p className="mb-6 text-sm text-muted">We will send a single-use reset link if the address has an account.</p>
    <ApiForm action="/api/auth/forgot" submit="Send reset link" success="If that account exists, a reset link has been sent." fields={[{ name: "email", label: "Email address", type: "email", autoComplete: "email" }]} />
    <p className="mt-4 text-sm"><Link className="text-cyan hover:underline" href="/login">Back to sign in</Link></p>
  </>);
}
