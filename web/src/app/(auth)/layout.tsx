import Link from "next/link";
import { Logo } from "@/components/ui";
import { Scanner } from "@/components/scanner";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 p-5 lg:grid-cols-2">
      <section className="hero hidden min-h-[40rem] flex-col justify-between !p-10 lg:flex">
        <Link href="/" className="self-start"><Logo size={52} /></Link>
        <Scanner className="mx-auto h-72" />
        <div>
          <p className="text-4xl font-extrabold leading-tight">Detect. Verify.<br /><span className="gradient-text">Stay Secure.</span></p>
          <p className="mt-3 text-muted">AI-powered deepfake and identity fraud screening, with human review where it matters.</p>
          <ul className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-emerald">{["MFA protected", "Encrypted storage", "Privacy first"].map((t) => <li key={t} className="rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1">{t}</li>)}</ul>
        </div>
      </section>
      <section className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-6 inline-block lg:hidden"><Logo /></Link>
        <div className="card sm:!p-8">{children}</div>
      </section>
    </main>
  );
}
