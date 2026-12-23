import { PageHeader } from "@/components/ui";
import { UploadForm } from "@/components/upload-form";
import { getSettings } from "@/lib/server/settings";

export const metadata = { title: "Image analysis" };

export default async function Page() {
  const s = await getSettings();
  return (<>
    <PageHeader eyebrow="Detection" title="Image Analysis" subtitle="Preview the file, confirm your permission, then submit." />
    <div className="max-w-2xl"><UploadForm kind="image" maxMb={s.maxImageMb} /></div>
  </>);
}
