import Link from "next/link";
import { redirect } from "next/navigation";
import { FileSearch, ScanFace, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/ui";
import { Scanner } from "@/components/scanner";
import { currentSession } from "@/lib/server/session";

const FEATURES = [
  [FileSearch, "Image and video checks", "Models look for swapped faces and fully generated pictures, and read the file's own origin data.", "accent-cyan"],
  [ScanFace, "Identity verification", "Consent first, a live camera photo, a head-turn check and a comparison with your reference image.", "accent-pink"],
  [Users, "A person decides", "Uncertain cases go to a human reviewer, and every decision is written to a tamper-evident log.", "accent-violet"],
  [ShieldCheck, "Privacy built in", "Files are encrypted, deleted on schedule, and only you and an assigned reviewer can open them.", "accent-emerald"],
] as const;
const STEPS = [["Upload", "Add a photo or video you are allowed to check, or right-click one in the browser.", "accent-cyan"], ["Analyse", "The models score it and the report explains what was and was not checked.", "accent-violet"], ["Decide", "Read the plain answer, confirm with the source, or ask a reviewer.", "accent-pink"]] as const;

export default async function Home() {
  if (await currentSession()) redirect("/dashboard");
  return (
    <div className="mx-auto max-w-6xl px-5">
      <header className="flex items-center justify-between py-5">
        <Logo size={40} />
        <nav aria-label="Account" className="flex gap-2"><Link href="/login" className="btn-ghost">Sign in</Link><Link href="/register" className="btn-primary hidden sm:inline-flex">Get started</Link></nav>
      </header>
      <main id="main">
        <section className="grid items-center gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:py-16">
          <div className="rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-xs font-semibold text-emerald">Deepfake and identity-fraud screening</p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] sm:text-6xl">Detect. Verify.<br /><span className="gradient-text">Stay Secure.</span></h1>
            <p className="mt-5 max-w-xl text-lg text-muted">Check a suspicious photo, video or identity claim, see a plain answer, and bring in a person when it matters.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/register" className="btn-primary !min-h-12 !px-7">Create free account</Link><Link href="/verify-report" className="btn-ghost !min-h-12">Verify a report</Link></div>
            <p className="mt-5 text-sm text-muted">Results are risk signals, not proof. No detector catches every fake.</p>
          </div>
          <div className="hero mx-auto w-full max-w-sm"><Scanner className="mx-auto w-full" /></div>
        </section>
        <section aria-labelledby="features" className="py-8">
          <h2 id="features" className="text-2xl font-bold">What it does</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">{FEATURES.map(([Icon, title, text, accent]) => (
            <article key={title} className={`card card-accent card-hover flex gap-4 ${accent}`}><span className="icon-tile"><Icon size={22} aria-hidden /></span><div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></div></article>
          ))}</div>
        </section>
        <section aria-labelledby="how" className="py-8">
          <h2 id="how" className="text-2xl font-bold">How it works</h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">{STEPS.map(([title, text, accent], i) => (
            <li key={title} className={`card card-accent ${accent}`}><span className="accent-text font-display text-4xl font-extrabold">0{i + 1}</span><h3 className="mt-3 font-bold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></li>
          ))}</ol>
        </section>
      </main>
      <footer className="border-t border-line py-6 text-sm text-muted">VERITAS AI · B.Tech major project</footer>
    </div>
  );
}
