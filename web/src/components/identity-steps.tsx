"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

async function upload(id: string, step: string, file: Blob) {
  const form = new FormData();
  form.set("step", step);
  form.set("file", file, `${step}.jpg`);
  const res = await fetch(`/api/identity/${id}`, { method: "PUT", body: form });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Upload failed");
}

function cameraHelp(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "The camera is blocked for this page. Click the camera or lock icon beside the address, allow the camera, then reload. Preview panes inside other apps usually block cameras: open this page in Chrome or Edge.";
  if (name === "NotFoundError") return "No camera was found. Connect one and try again.";
  if (name === "NotReadableError") return "The camera is busy or switched off. Close other apps that use it (Zoom, Teams, the Camera app) and try again.";
  return "The camera could not be started. Open this page in Chrome or Edge over https or http://localhost and try again.";
}

export function CameraCapture({ id, direction }: { id: string; direction: string }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [step, setStep] = useState<"capture" | "turn">("capture");
  const [live, setLive] = useState(false);
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setLive(false); };
  useEffect(() => stop, []);

  async function start() {
    setError(""); setShot(null);
    try {
      // Undefined on pages served over plain http from anywhere but localhost.
      if (!navigator.mediaDevices) throw new Error("insecure page");
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 1280 } });
      video.current!.srcObject = stream.current;
      await video.current!.play();
      setLive(true);
    } catch (e) { stop(); setError(cameraHelp(e)); }
  }

  function take() {
    const v = video.current!;
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob((blob) => { if (blob) setShot({ blob, url: URL.createObjectURL(blob) }); stop(); }, "image/jpeg", 0.92);
  }

  return (
    <div className="card space-y-4">
      <p role="status" className="text-center font-semibold">{step === "capture" ? "Photo 1 of 2: look straight at the camera." : `Photo 2 of 2: turn your head to your ${direction}, then capture.`}</p>
      <div className="relative mx-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-2xl border border-emerald/40 bg-bg">
        <video ref={video} muted playsInline className={`size-full -scale-x-100 object-cover ${shot ? "hidden" : ""}`} />
        {shot && <img src={shot.url} alt="Your captured photo" className="size-full object-cover" />}
        <div aria-hidden className="pointer-events-none absolute inset-[12%_28%] rounded-[50%] border-2 border-dashed border-emerald/70" />
      </div>
      {error && <p role="alert" className="text-sm text-crit">{error}</p>}
      <div className="flex justify-center gap-2">
        {!live && !shot && <button type="button" className="btn-primary" onClick={start}>Start camera</button>}
        {live && <button type="button" className="btn-primary" onClick={take}>Capture</button>}
        {shot && <><button type="button" className="btn-ghost" onClick={start}>Retake</button>
          <button type="button" className="btn-primary" disabled={busy} onClick={async () => {
            setBusy(true); setError("");
            try {
              await upload(id, step, shot.blob);
              if (step === "capture") { setStep("turn"); setBusy(false); await start(); }
              else { router.push(`/identity/${id}/reference`); router.refresh(); }
            }
            catch (e) { setError((e as Error).message); setBusy(false); }
          }}>{busy ? "Uploading…" : "Use this photo"}</button></>}
      </div>
    </div>
  );
}

export function ReferenceUpload({ id }: { id: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError("");
      try { await upload(id, "reference", file!); router.push(`/identity/${id}/result`); router.refresh(); }
      catch (err) { setError((err as Error).message); setBusy(false); }
    }}>
      <div><label className="label" htmlFor="ref">Reference photo or ID image (JPG, PNG, WEBP)</label><input id="ref" type="file" accept="image/jpeg,image/png,image/webp" className="input" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
      {error && <p role="alert" className="text-sm text-crit">{error}</p>}
      <button className="btn-primary w-full" disabled={!file || busy}>{busy ? "Uploading…" : "Submit for comparison"}</button>
    </form>
  );
}

export function AutoRefresh({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), 2000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}
