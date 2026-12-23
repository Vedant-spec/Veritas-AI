import { ActionButton } from "./api-form";

export function UserActions({ id, role, status, mfa }: { id: string; role: string; status: string; mfa: boolean }) {
  const url = `/api/admin/users/${id}`;
  const act = (label: string, payload: object, confirm: string, className = "btn-ghost") => <ActionButton url={url} method="PATCH" label={label} payload={payload} confirm={confirm} className={className} />;
  return (
    <div className="flex flex-wrap gap-1.5">
      {status === "ACTIVE" ? act("Suspend", { status: "SUSPENDED" }, "Suspend this account and end its sessions?", "btn-danger") : act("Reactivate", { status: "ACTIVE" }, "Reactivate this account?")}
      {role !== "REVIEWER" ? act("Make reviewer", { role: "REVIEWER" }, "Give reviewer access?") : act("Remove reviewer", { role: "USER" }, "Remove reviewer access?")}
      {role !== "ADMIN" ? act("Make admin", { role: "ADMIN" }, "Give FULL administrator access?") : act("Remove admin", { role: "USER" }, "Remove administrator access?")}
      {mfa && act("Reset MFA", { resetMfa: true }, "Only continue after verifying the person's identity out of band. Reset MFA?")}
    </div>
  );
}
