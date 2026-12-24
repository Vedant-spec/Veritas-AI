import Link from "next/link";
import { ArrowRight, ImageIcon, Lock, UserCheck, Users, Video, Scale } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { getSettings } from "@/lib/server/settings";

export const metadata = { title: "Detection Center" };

const PROMISES = [[UserCheck, "You confirm permission before each upload", "accent-emerald"], [Lock, "Only you and assigned reviewers can view files", "accent-sky"], [Scale, "Results are risk indications, not verdicts", "accent-amber"], [Users, "Flagged items can be reviewed by a person", "accent-pink"]] as const;

export default async function Detect() {
  const s = await getSettings();
  const options = [
    ["/detect/image", "Image analysis", `JPG, PNG, WEBP up to ${s.maxImageMb} MB`, ImageIcon, "accent-cyan"],
    ["/detect/video", "Video analysis", `MP4, WEBM up to ${s.maxVideoMb} MB, sampled frame by frame`, Video, "accent-violet"],
  ] as const;
  return (<>
    <PageHeader eyebrow="Detection" title="Detection Center" subtitle="Choose what you want to check. Files are encrypted in storage and deleted after the retention period." />
    <div className="grid gap-4 sm:grid-cols-2">{options.map(([href, title, hint, Icon, accent]) => (
      <Link key={href} href={href} className={`card card-accent card-hover group flex min-h-64 flex-col !p-8 ${accent}`}>
        <span className="icon-tile !size-16"><Icon size={30} aria-hidden /></span>
        <h2 className="mt-6 text-2xl font-bold">{title}</h2>
        <p className="mt-2 text-sm text-muted">{hint}</p>
        <span className="mt-auto inline-flex items-center gap-2 pt-6 font-semibold text-[var(--a)]">Start <ArrowRight size={18} aria-hidden className="transition group-hover:translate-x-1" /></span>
      </Link>
    ))}</div>
    <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{PROMISES.map(([Icon, text, accent]) => (
      <li key={text} className={`card card-accent flex items-center gap-3 !p-4 text-sm ${accent}`}><span className="icon-tile !size-10"><Icon size={18} aria-hidden /></span>{text}</li>
    ))}</ul>
  </>);
}
