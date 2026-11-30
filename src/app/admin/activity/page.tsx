import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, IndianRupee, MessageSquare, Settings, ShieldCheck, UserRound } from "lucide-react";
import { Pagination } from "@/components/ui/pagination";
import { Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { AuditEntityType } from "@/modules/audit/application/ports";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 40;
const TYPES: { value: AuditEntityType; label: string }[] = [
  { value: "appointment", label: "Sessions" },
  { value: "practice", label: "Prices & hours" },
  { value: "user", label: "Clients" },
  { value: "payment", label: "Payments" },
];
const ICON = {
  appointment: CalendarCheck,
  practice: Settings,
  consultant: UserRound,
  user: ShieldCheck,
  chat: MessageSquare,
  payment: IndianRupee,
} as const;

function entityHref(type: string, id: string | null) {
  if (!id) return null;
  if (type === "appointment") return `/admin/appointments/${id}`;
  if (type === "practice") return "/admin/settings";
  if (type === "payment") return `/admin/payments?focus=${id}`;
  return null;
}

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; page?: string }>;
}) {
  const viewer = await requirePortal("ADMIN");
  const sp = await searchParams;
  const type = TYPES.find((t) => t.value === sp.type)?.value;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const { items, total } = await container().audit.list({ entityType: type, page, pageSize: PAGE_SIZE });

  const href = (next: { type?: string | null; page?: number }) => {
    const p = new URLSearchParams();
    const t = next.type === undefined ? type : next.type;
    if (t) p.set("type", t);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    const s = p.toString();
    return s ? `/admin/activity?${s}` : "/admin/activity";
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Activity" description="Everything changed in the admin, newest first." />

      <SegmentedNav
        items={[
          { href: href({ type: null, page: 1 }), label: "Everything", active: !type },
          ...TYPES.map((t) => ({ href: href({ type: t.value, page: 1 }), label: t.label, active: type === t.value })),
        ]}
      />

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <EmptyState title="Nothing recorded yet" description="Actions like confirming sessions, editing prices and suspending clients show up here." />
        ) : (
          <>
            <ol className="divide-y divide-line">
              {items.map((e) => {
                const Icon = ICON[e.entityType as keyof typeof ICON] ?? ShieldCheck;
                const link = entityHref(e.entityType, e.entityId);
                return (
                  <li key={e.id} className="flex gap-3 px-4 py-3.5 sm:px-5">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-ink-2">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] leading-snug">
                        {link ? (
                          <Link href={link} className="hover:underline">
                            {e.summary}
                          </Link>
                        ) : (
                          e.summary
                        )}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-3">
                        <span className="font-medium text-ink-2">{e.actor?.name ?? "System"}</span>
                        <time dateTime={e.createdAt.toISOString()} title={formatDateTime(e.createdAt, viewer.timezone)}>
                          {formatRelative(e.createdAt)}
                        </time>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} hrefFor={(p) => href({ page: p })} />
          </>
        )}
      </Card>
    </div>
  );
}
