"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, LogOut, Search, ShieldCheck, User } from "lucide-react";
import { send } from "./api-form";

export function TopBar({ name, email, unread }: { name: string; email: string; unread: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menu.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);

  const item = "flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-emerald/10";
  return (
    <header className="mb-6 flex items-center gap-3">
      <form role="search" action="/history" className="relative max-w-md flex-1">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input name="q" type="search" aria-label="Search your analyses" placeholder="Search your analyses…" maxLength={100} className="input !pl-9" />
      </form>
      <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="btn-ghost relative ml-auto !px-3">
        <Bell size={18} aria-hidden className="text-warn" />
        {unread > 0 && <span aria-hidden className="absolute -right-1 -top-1 rounded-full bg-warn px-1.5 text-[11px] font-bold text-bg">{unread > 99 ? "99+" : unread}</span>}
      </Link>
      <div ref={menu} className="relative">
        <button type="button" className="btn-ghost !px-2.5" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen(!open)}>
          <span aria-hidden className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-violet to-cyan font-bold text-bg">{name.charAt(0).toUpperCase()}</span>
          <span className="hidden sm:inline">{name.split(" ")[0]}</span>
          <ChevronDown size={14} aria-hidden />
        </button>
        {open && (
          <div className="pop absolute right-0 z-20 mt-2 w-60 rounded-xl border border-line bg-card p-2 shadow-2xl" onClick={() => setOpen(false)}>
            <p className="truncate px-3 py-1 text-xs text-muted">{email}</p>
            <Link className={item} href="/settings/profile"><User size={15} aria-hidden /> Profile</Link>
            <Link className={item} href="/settings/security"><ShieldCheck size={15} aria-hidden /> Security</Link>
            <button type="button" className={item} onClick={async () => { await send("/api/auth/logout", "POST").catch(() => {}); router.push("/login"); router.refresh(); }}><LogOut size={15} aria-hidden /> Sign out</button>
          </div>
        )}
      </div>
    </header>
  );
}
