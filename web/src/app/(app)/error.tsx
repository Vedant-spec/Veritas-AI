"use client";
export default function AppError({ reset }: { reset: () => void }) {
  return <div role="alert" className="card mx-auto max-w-md text-center"><h1 className="text-lg font-bold">This page could not load</h1><p className="mt-2 text-sm text-muted">The service may be temporarily unavailable.</p><button className="btn-primary mt-4" onClick={reset}>Try again</button></div>;
}
