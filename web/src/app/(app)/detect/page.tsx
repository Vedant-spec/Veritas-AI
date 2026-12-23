import Link from "next/link";
import { ImageIcon, Video } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { getSettings } from "@/lib/server/settings";

export const metadata = { title: "Detection Center" };

export default async function Detect() {
  const s = await getSettings();
  const options = [
    ["/detect/image", "Image analysis", `JPG, PNG, WEBP up to ${s.maxImageMb} MB`, ImageIcon],
    ["/detect/video", "Video analysis", `MP4, WEBM up to ${s.maxVideoMb} MB, sampled frame by frame`, Video],
  ] as const;
  return (<>
    <PageHeader eyebrow="Detection" title="Detection Center" subtitle="Choose what you want to check. Files are encrypted in storage and deleted after the retention period." />
    <div className="grid gap-4 sm:grid-cols-2">{options.map(([href, title, hint, Icon]) => (
      <Link key={href} href={href} className="card card-hover p-8"><Icon className="text-emerald" size={36} aria-hidden /><h2 className="mt-4 text-lg font-bold">{title}</h2><p className="mt-1 text-sm text-muted">{hint}</p></Link>
    ))}</div>
    <ul className="card mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
      <li>✓ You confirm permission before each upload</li><li>✓ Only you and assigned reviewers can view files</li><li>✓ Results are risk indications, not verdicts</li><li>✓ Flagged items can be reviewed by a person</li>
    </ul>
  </>);
}
