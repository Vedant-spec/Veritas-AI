import type { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/server/page";
import { db } from "@/lib/server/db";
import { ApiForm } from "@/components/api-form";
import { UserActions } from "@/components/user-row-actions";
import { PageHeader, Pager, StatusBadge, Table } from "@/components/ui";

export const metadata = { title: "User management" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const me = await requireUser(["ADMIN"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.slice(0, 100);
  const where: Prisma.UserWhereInput = { status: { not: "DELETED" }, ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : {}) };
  const [rows, total] = await Promise.all([db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 20, take: 20 }), db.user.count({ where })]);
  return (<>
    <PageHeader eyebrow="Administration" title="User Management" />
    <form role="search" className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search users" className="input max-w-xs" /><button className="btn-ghost">Search</button></form>
    <div className="card"><Table head={["User", "Role", "Status", "MFA", "Actions"]}>{rows.map((u) => (
      <tr key={u.id}><td><p className="font-medium">{u.name}</p><p className="text-xs text-muted">{u.email}</p></td><td>{u.role}</td><td><StatusBadge status={u.status} /></td><td>{u.mfaEnabled ? "On" : "Off"}</td><td>{u.id === me.id ? <span className="text-xs text-muted">You</span> : <UserActions id={u.id} role={u.role} status={u.status} mfa={u.mfaEnabled} />}</td></tr>
    ))}</Table><Pager page={page} pages={Math.ceil(total / 20)} params={{ q }} /></div>
    <section className="card mt-4 max-w-lg"><h2 className="eyebrow mb-3">Create account</h2><ApiForm action="/api/admin/users" submit="Create user" success="Account created." resetOnSuccess fields={[
      { name: "name", label: "Full name" }, { name: "email", label: "Email", type: "email", autoComplete: "off" }, { name: "password", label: "Temporary password", type: "password", autoComplete: "new-password" },
      { name: "role", label: "Role", type: "select", options: [["USER", "User"], ["REVIEWER", "Reviewer"], ["ADMIN", "Administrator"]] },
    ]} /></section>
  </>);
}
