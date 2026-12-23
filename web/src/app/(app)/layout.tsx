import { Nav } from "@/components/nav";
import { TopBar } from "@/components/topbar";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } });
  return (
    <div className="lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-card focus:p-3">Skip to content</a>
      <Nav role={user.role} name={user.name} unread={unread} />
      <main id="main" className="mx-auto w-full max-w-6xl min-w-0 p-4 sm:p-6 lg:p-8"><TopBar name={user.name} email={user.email} unread={unread} />{children}</main>
    </div>
  );
}
