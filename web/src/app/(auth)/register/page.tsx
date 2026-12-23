import Link from "next/link";
import { ApiForm } from "@/components/api-form";

export const metadata = { title: "Create account" };
export default function Register() {
  return (<>
    <h1 className="text-2xl font-bold">Create your account</h1>
    <p className="mb-6 text-sm text-muted">Use a long, unique password. You can turn on MFA after signing up.</p>
    <ApiForm action="/api/auth/register" submit="Continue securely" redirect="/dashboard" fields={[
      { name: "name", label: "Full name", autoComplete: "name" },
      { name: "email", label: "Email address", type: "email", autoComplete: "email" },
      { name: "password", label: "Password", type: "password", autoComplete: "new-password", help: "At least 12 characters." },
      { name: "consent", label: "I understand that uploads are processed to produce risk indications, stored encrypted and deleted after the retention period.", type: "checkbox" },
    ]} />
    <p className="mt-4 text-sm text-muted">Already registered? <Link className="text-cyan hover:underline" href="/login">Sign in</Link></p>
  </>);
}
