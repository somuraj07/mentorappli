import type { Metadata } from "next";
import Link from "next/link";
import { CreateStaffDialog, ResetPasswordDialog, RoleSelect, SuspendToggle } from "@/components/admin/team-controls";
import { Avatar, Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatDate, formatRelative } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Team" };
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const actor = await requirePortal("SUPER_ADMIN");
  const staff = await container().identity.staff.list();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Team"
        description="Issue logins for admins, change roles, reset passwords or suspend access. Suspension signs them out immediately."
        actions={<CreateStaffDialog />}
      />

      <Card className="overflow-hidden">
        {staff.length === 0 ? (
          <EmptyState title="No staff yet" />
        ) : (
          <ul className="divide-y divide-line">
            {staff.map((s) => {
              const self = s.id === actor.id;
              return (
                <li key={s.id} className={s.isActive ? "" : "bg-sunken/40"}>
                  <div className="flex flex-col gap-3 px-4 py-4 sm:px-5 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar name={s.name} size={40} />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-medium">
                          <span className="truncate">{s.name}</span>
                          {self ? <span className="text-[12px] font-normal text-ink-3">(you)</span> : null}
                          {!s.isActive ? <Badge tone="danger">Suspended</Badge> : null}
                        </p>
                        <p className="truncate text-[12.5px] text-ink-3">
                          {s.email}
                          {s.phone ? ` · ${s.phone}` : ""}
                        </p>
                        <p className="mt-0.5 text-[12px] text-ink-3">
                          Joined {formatDate(s.createdAt, actor.timezone)}
                          {s.createdBy ? ` · added by ${s.createdBy}` : ""}
                        </p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-3 gap-4 text-[12.5px] md:w-[300px]">
                      <div>
                        <dt className="text-ink-3">Confirmed</dt>
                        <dd className="font-medium tabular">{s.confirmed}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-3">Messages</dt>
                        <dd className="font-medium tabular">{s.messages}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-3">Last action</dt>
                        <dd className="truncate font-medium">{s.lastActiveAt ? formatRelative(s.lastActiveAt) : "—"}</dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
                      <RoleSelect userId={s.id} role={s.role} disabled={self} />
                      {!self ? <ResetPasswordDialog userId={s.id} name={s.name} /> : null}
                      <SuspendToggle userId={s.id} isActive={s.isActive} disabled={self} />
                      <Link href={`/admin/activity?actor=${s.id}`} className="px-2 text-[12.5px] text-ink-2 hover:text-ink">
                        Activity
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
