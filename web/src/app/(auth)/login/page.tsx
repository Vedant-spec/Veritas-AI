import Link from "next/link";
import { ApiForm } from "@/components/api-form";

export const metadata = { title: "Sign in" };
export default function Login() {
  return (<>
    <h1 className="text-2xl font-bold">Welcome back</h1>
    <p className="mb-6 text-sm text-muted">Sign in to your secure workspace.</p>
    <ApiForm action="/api/auth/login" submit="Continue securely" redirect="/dashboard" mfaRedirect="/mfa" fields={[
      { name: "email", label: "Email address", type: "email", autoComplete: "email" },
      { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
    ]} />
    <p className="mt-4 flex justify-between text-sm"><Link className="text-cyan hover:underline" href="/forgot-password">Forgot password?</Link><Link className="text-cyan hover:underline" href="/register">Create account</Link></p>
    <p className="mt-2 text-sm"><Link className="text-muted hover:underline" href="/recovery">Lost your authenticator?</Link></p>
  </>);
}
