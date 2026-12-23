"use client";
import { useState } from "react";

type Frame = { index: number; timestampMs: number; score: number };

export function Evidence({ id, video, demo, frames }: { id: string; video: boolean; demo: boolean; frames: Frame[] }) {
  const [selected, setSelected] = useState(0);
  const frame = frames[selected];
  if (!video) return (
    <figure className="card">
      <img src={`/api/analyses/${id}/media`} alt="The analysed image" className="mx-auto max-h-[32rem] rounded-xl" />
      <figcaption className="mt-3 text-center text-sm text-muted">The current detector does not localise regions, so no areas are highlighted.</figcaption>
    </figure>
  );
  return (
    <div className="space-y-4">
      <video src={`/api/analyses/${id}/media`} controls className="card mx-auto max-h-96 w-full" />
      {frame && <figure className="card"><img src={`/api/analyses/${id}/frames/${frame.index}`} alt={`Sampled frame at ${(frame.timestampMs / 1000).toFixed(1)} seconds`} className="mx-auto max-h-80 rounded-xl" /><figcaption className="mt-2 text-center text-sm">Frame at {(frame.timestampMs / 1000).toFixed(1)}s: {demo ? "synthetic" : ""} score {frame.score}/100</figcaption></figure>}
      <div className="card grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">{frames.map((f, i) => (
        <button key={f.index} type="button" aria-pressed={i === selected} onClick={() => setSelected(i)} className={`cursor-pointer overflow-hidden rounded-xl border-2 text-xs transition ${i === selected ? "border-emerald" : "border-transparent hover:border-line"}`}>
          <img src={`/api/analyses/${id}/frames/${f.index}`} alt="" className="aspect-video w-full object-cover" />
          <span className="block py-1">{(f.timestampMs / 1000).toFixed(1)}s · {f.score}</span>
        </button>
      ))}</div>
    </div>
  );
}
