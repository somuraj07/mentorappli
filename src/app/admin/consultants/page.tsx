import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquare, Phone, Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { Avatar, Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/cn";
import { isSuperAdmin } from "@/modules/identity/domain/role";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Mentors" };

const DAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];

export default async function AdminConsultantsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const actor = await requirePortal("STAFF");
  const canEdit = isSuperAdmin(actor.role);
  const all = await container().consultants.queries.listAll();
  const filter = (await searchParams).show;
  const consultants = filter === "active" ? all.filter((c) => c.isActive) : filter === "hidden" ? all.filter((c) => !c.isActive) : all;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Mentors"
        description={
          canEdit
            ? "Profiles, prices and the weekly hours availability checks run against."
            : "Who clients can book, their prices and hours. Ask a super admin to change a profile."
        }
        actions={
          canEdit ? (
            <ButtonLink href="/admin/consultants/new">
              <Plus /> Add mentor
            </ButtonLink>
          ) : null
        }
      />

      <SegmentedNav
        items={[
          { href: "/admin/consultants", label: "All", count: all.length, active: !filter },
          { href: "/admin/consultants?show=active", label: "Active", count: all.filter((c) => c.isActive).length, active: filter === "active" },
          { href: "/admin/consultants?show=hidden", label: "Hidden", count: all.filter((c) => !c.isActive).length, active: filter === "hidden" },
        ]}
      />

      <Card className="overflow-hidden">
        {consultants.length === 0 ? (
          <EmptyState
            title="No mentors yet"
            description="Add your first mentor, then set their working hours so clients can book."
            action={canEdit ? <ButtonLink href="/admin/consultants/new" size="sm">Add mentor</ButtonLink> : undefined}
          />
        ) : (
          <ul className="divide-y divide-line">
            {consultants.map((c) => {
              const inner = (
                <>
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={c.name} src={c.avatarUrl} size={44} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium">
                        <span className="truncate">{c.name}</span>
                        <Badge tone={c.isActive ? "success" : "neutral"}>{c.isActive ? "Listed" : "Hidden"}</Badge>
                        {c.login ? (
                          !c.login.isActive ? (
                            <Badge tone="danger">Login suspended</Badge>
                          ) : !c.isActive ? (
                            <Badge tone="warning">Awaiting activation</Badge>
                          ) : (
                            <Badge tone="info">Runs own profile</Badge>
                          )
                        ) : canEdit ? (
                          <Badge>No login</Badge>
                        ) : null}
                      </p>
                      <p className="truncate text-[12.5px] text-ink-3">{c.headline}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 tabular">
                      <MessageSquare className="size-3.5 text-ink-3" /> {formatMoney(c.chatRate)}/min
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular">
                      <Phone className="size-3.5 text-ink-3" /> {formatMoney(c.callRate)}/min
                    </span>
                    <div className="flex gap-1" aria-label={`Works ${c.workingDays.length} days a week`}>
                      {DAY_INITIALS.map((d, i) => (
                        <span
                          key={i}
                          className={cn(
                            "grid size-5 place-items-center rounded text-[10.5px] font-medium",
                            c.workingDays.includes(i) ? "bg-accent text-on-accent" : "bg-sunken text-ink-3",
                          )}
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                    <span className="text-ink-3 tabular">{c.upcomingSessions} upcoming</span>
                  </div>
                  {c.workingDays.length === 0 ? <p className="text-[12px] text-warning">No hours set — not bookable</p> : null}
                </>
              );
              return (
                <li key={c.id}>
                  {canEdit ? (
                    <Link href={`/admin/consultants/${c.id}`} className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-paper sm:px-5 lg:flex-row lg:items-center">
                      {inner}
                    </Link>
                  ) : (
                    <div className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
