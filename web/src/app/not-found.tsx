import Link from "next/link";

export default function NotFound() {
  return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-2xl font-bold">Not found</h1><p className="mt-2 text-muted">This item does not exist or you do not have access to it.</p><Link href="/dashboard" className="btn-primary mt-6">Back to dashboard</Link></div></main>;
}
