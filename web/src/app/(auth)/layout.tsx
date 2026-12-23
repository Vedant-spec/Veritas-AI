import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-8 p-5 lg:grid-cols-2">
      <section className="card hidden h-[34rem] flex-col justify-between p-10 lg:flex">
        <Logo size={64} />
        <div>
          <p className="text-3xl font-bold leading-tight">Detect. Verify.<br /><span className="text-emerald">Stay Secure.</span></p>
          <p className="mt-3 text-muted">AI-powered deepfake and identity fraud screening, with human review where it matters.</p>
        </div>
        <p className="text-xs uppercase tracking-widest text-muted">MFA protected • Encrypted storage • Privacy first</p>
      </section>
      <section className="mx-auto w-full max-w-md">
        <div className="mb-6 lg:hidden"><Logo /></div>
        {children}
      </section>
    </main>
  );
}
