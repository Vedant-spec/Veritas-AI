export default function Loading() {
  return <div role="status" aria-label="Loading" className="space-y-4"><div className="skeleton h-10 w-64" /><div className="grid gap-4 sm:grid-cols-3"><div className="skeleton h-28" /><div className="skeleton h-28" /><div className="skeleton h-28" /></div><div className="skeleton h-72" /></div>;
}
