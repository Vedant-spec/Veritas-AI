import Link from "next/link";

export function SettingsTabs({ current }: { current: "profile" | "security" | "privacy" | "api" }) {
  return <nav aria-label="Settings" className="mb-5 flex flex-wrap gap-2">{([["profile", "Profile"], ["security", "Security"], ["privacy", "Privacy and data"], ["api", "API keys"]] as const).map(([k, l]) => <Link key={k} href={`/settings/${k}`} aria-current={current === k ? "page" : undefined} className={`btn-ghost ${current === k ? "!border-emerald bg-emerald/15 text-emerald" : ""}`}>{l}</Link>)}</nav>;
}
