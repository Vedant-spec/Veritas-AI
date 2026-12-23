import { Logo } from "@/components/ui";
import { ReportVerifier } from "@/components/report-verifier";

export const metadata = { title: "Verify a report" };

export default function Page() {
  return (
    <main id="main" className="mx-auto max-w-lg p-5">
      <Logo />
      <h1 className="mt-6 text-2xl font-bold">Verify a report</h1>
      <p className="mb-4 text-sm text-muted">Check that a VERITAS AI PDF has not been edited. This confirms the document, not whether the analysed media is genuine.</p>
      <section className="card"><ReportVerifier /></section>
    </main>
  );
}
