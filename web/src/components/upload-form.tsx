"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Video } from "lucide-react";

function BatchNote({ count }: { count: number }) {
  return count > 1 ? <p className="text-sm text-muted">{count} images selected. Each is analysed separately (up to 5 at a time).</p> : null;
}

export function UploadForm({ kind, maxMb }: { kind: "image" | "video"; maxMb: number }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const file = files[0] ?? null;
  const [preview, setPreview] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const accept = kind === "image" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm";

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(list: FileList | null | undefined) {
    setError("");
    const chosen = Array.from(list ?? []);
    if (!chosen.length) return;
    if (chosen.length > 5) return setError("Choose at most 5 images at a time.");
    if (chosen.some((f) => !accept.split(",").includes(f.type))) return setError("That file type is not supported.");
    if (chosen.some((f) => f.size > maxMb * 1024 * 1024)) return setError(`Each file must be under ${maxMb} MB.`);
    setFiles(chosen);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return setError("Choose a file first.");
    setBusy(true); setError("");
    const purpose = String(new FormData(e.currentTarget).get("purpose") ?? "");
    const ids: string[] = [];
    let failure = "";
    for (const f of files) {
      const form = new FormData();
      form.set("file", f); form.set("kind", kind); form.set("purpose", purpose); form.set("consent", String(consent));
      const res = await fetch("/api/analyses", { method: "POST", body: form }).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (res?.ok) ids.push(data.id);
      else { failure = `${f.name}: ${data?.error ?? "Upload failed. Check your connection and try again."}`; break; }
    }
    if (!failure) return router.push(files.length === 1 ? `/analyses/${ids[0]}/progress` : "/history");
    setFiles(files.slice(ids.length)); // keep only what still needs uploading
    setError(ids.length ? `${ids.length} uploaded (see History). ${failure}` : failure);
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className={`card card-accent space-y-4 ${kind === "image" ? "accent-cyan" : "accent-violet"}`}>
      <label onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files); }}
        className={`flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition focus-within:border-cyan hover:border-[var(--a)] ${drag ? "border-[var(--a)] bg-sky/20" : "border-[color-mix(in_srgb,var(--a)_55%,transparent)] bg-bg/40"}`}>
        {preview && kind === "image" ? <img src={preview} alt="Preview of the selected file" className="max-h-64 rounded-xl" />
          : preview ? <video src={preview} controls className="max-h-64 rounded-xl" />
          : <><span className="icon-tile !size-16">{kind === "image" ? <ImagePlus size={30} aria-hidden /> : <Video size={30} aria-hidden />}</span><span className="text-lg font-semibold">{kind === "image" ? "Drop an image here, or click to browse" : "Drop a video here, or click to browse"}</span></>}
        <span className="text-xs text-muted">{files.length ? files.map((f) => f.name).join(", ") : `${kind === "image" ? "JPG, PNG or WEBP" : "MP4 or WEBM"} up to ${maxMb} MB`}</span>
        <input type="file" accept={accept} className="sr-only" multiple={kind === "image"} onChange={(e) => pick(e.target.files)} />
      </label>
      <BatchNote count={files.length} />
      <div><label className="label" htmlFor="purpose">Purpose (optional)</label><input id="purpose" name="purpose" className="input" maxLength={200} placeholder="Why are you checking this?" /></div>
      <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4 accent-emerald" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>I have permission to analyse this content, and understand the result is a signal, not proof.</span></label>
      {error && <p role="alert" className="text-sm text-crit">{error}</p>}
      <button className="btn-primary w-full" disabled={busy || !file || !consent}>{busy ? "Uploading…" : "Analyse"}</button>
    </form>
  );
}
