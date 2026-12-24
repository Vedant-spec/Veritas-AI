"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Activity, Bell, Bot, ClipboardCheck, FileText, Gauge, History, LayoutDashboard, LogOut, Menu, Plus, ScanSearch, ScrollText, Settings, SlidersHorizontal, UserCheck, UserCog, Users, X } from "lucide-react";
import { Logo } from "./ui";
import { send } from "./api-form";

const USER = [
  ["/dashboard", "Dashboard", LayoutDashboard, "accent-emerald"], ["/detect", "Detection Center", ScanSearch, "accent-cyan"], ["/identity", "Identity Verification", UserCheck, "accent-pink"],
  ["/history", "Analysis History", History, "accent-sky"], ["/notifications", "Notifications", Bell, "accent-amber"], ["/settings/profile", "Settings", Settings, "accent-violet"],
] as const;
const REVIEWER = [["/review", "Review Queue", ClipboardCheck, "accent-emerald"], ["/review/history", "Review History", FileText, "accent-sky"]] as const;
const ADMIN = [
  ["/admin", "Admin Overview", Gauge, "accent-violet"], ["/admin/users", "Users", Users, "accent-cyan"], ["/admin/reviewers", "Reviewers", UserCog, "accent-emerald"],
  ["/admin/audit", "Audit Logs", ScrollText, "accent-amber"], ["/admin/models", "AI Models", Bot, "accent-pink"], ["/admin/settings", "System Settings", SlidersHorizontal, "accent-sky"],
] as const;

export function Nav({ role, name, unread }: { role: "USER" | "REVIEWER" | "ADMIN"; name: string; unread: number }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const groups = [["Workspace", USER], ...(role === "REVIEWER" ? [["Reviewer", REVIEWER] as const] : []), ...(role === "ADMIN" ? [["Administration", ADMIN] as const] : [])] as const;
  const all: string[] = groups.flatMap(([, items]) => items.map((i) => i[0] as string));
  // The longest matching prefix wins, so /review/history does not also highlight /review.
  const current = all.filter((h) => path === h || path.startsWith(`${h}/`) || (h === "/settings/profile" && path.startsWith("/settings"))).sort((a, b) => b.length - a.length)[0]
    ?? (path.startsWith("/analyses") ? "/history" : "");

  return (
    <aside className="border-b border-line bg-bg2/60 backdrop-blur-xl lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between p-4">
        <Link href="/dashboard"><Logo /></Link>
        <button type="button" className="btn-ghost px-3 lg:hidden" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={18} /> : <Menu size={18} />}</button>
      </div>
      <div className={`${open ? "block" : "hidden"} flex-1 overflow-y-auto px-3 pb-4 lg:flex lg:flex-col`}>
        <Link href="/detect" className="btn-primary mb-4 w-full" onClick={() => setOpen(false)}><Plus size={17} aria-hidden /> New check</Link>
        <nav aria-label="Main" className="flex-1" onClick={() => setOpen(false)}>
          {groups.map(([title, items]) => (
            <div key={title} className="mb-4">
              <p className="px-3 pb-1 text-[11px] uppercase tracking-widest text-muted/70">{title}</p>
              {items.map(([href, label, Icon, accent]) => (
                <Link key={href} href={href} aria-current={current === href ? "page" : undefined}
                  className={`${accent} mb-1 relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${current === href ? "nav-active font-semibold text-ink" : "border-transparent text-muted hover:translate-x-0.5 hover:bg-sky/10 hover:text-ink"}`}>
                  <Icon size={18} aria-hidden className="text-[var(--a)]" /> <span className="flex-1">{label}</span>
                  {href === "/notifications" && unread > 0 && <span className="rounded-full bg-warn px-1.5 text-[11px] font-bold text-bg">{unread}</span>}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="rounded-xl border border-violet/40 bg-violet/10 p-3 text-xs">
          <p className="flex items-center gap-2 font-semibold text-emerald"><Activity size={14} aria-hidden /> {name}</p>
          <p className="mt-0.5 text-muted">{role.charAt(0) + role.slice(1).toLowerCase()} account</p>
          <button type="button" className="mt-2 flex cursor-pointer items-center gap-2 text-muted hover:text-crit" onClick={async () => { await send("/api/auth/logout", "POST").catch(() => {}); router.push("/login"); router.refresh(); }}>
            <LogOut size={14} aria-hidden /> Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
