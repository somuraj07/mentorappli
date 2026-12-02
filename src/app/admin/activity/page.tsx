import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowUpRight, CalendarCheck, History, IndianRupee, Layers, MessageSquare, Settings, ShieldCheck, UserRound, Users } from "lucide-react";
import { Pagination } from "@/components/ui/pagination";
import { Avatar, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { dateKeyInZone } from "@/core/time/zoned";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, formatRelative, formatTime } from "@/lib/format";
import type { AuditEntityType } from "@/modules/audit/application/ports";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 40;
const TYPES: { value: AuditEntityType; label: string; icon: typeof Activity }[] = [
  { value: "appointment", label: "Sessions", icon: CalendarCheck },
  { value: "practice", label: "Prices & hours", icon: Settings },
  { value: "user", label: "Clients", icon: Users },
  { value: "payment", label: "Payments", icon: IndianRupee },
];
const META: Record<string, { icon: typeof Activity; tint: string; label: string }> = {
  appointment: { icon: CalendarCheck, tint: "bg-accent-soft text-accent-strong", label: "Session" },
  practice: { icon: Settings, tint: "bg-gold-soft text-gold-ink", label: "Prices & hours" },
  consultant: { icon: UserRound, tint: "bg-gold-soft text-gold-ink", label: "Profile" },
  user: { icon: ShieldCheck, tint: "bg-info-soft text-info", label: "Client" },
  chat: { icon: MessageSquare, tint: "bg-violet-soft text-violet", label: "Chat" },
  payment: { icon: IndianRupee, tint: "bg-success-soft text-success", label: "Payment" },
};
const FALLBACK = { icon: ShieldCheck, tint: "bg-sunken text-ink-2", label: "Other" };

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
  const tz = viewer.timezone;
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

  const today = dateKeyInZone(new Date(), tz);
  const yesterday = dateKeyInZone(new Date(Date.now() - 86_400_000), tz);
  const groups = new Map<string, typeof items>();
  for (const e of items) {
    const key = dateKeyInZone(e.createdAt, tz);
    const label = key === today ? "Today" : key === yesterday ? "Yesterday" : formatDate(e.createdAt, tz);
    groups.set(label, [...(groups.get(label) ?? []), e]);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <PageHeader icon={History} title="Activity" />

      <SegmentedNav
        items={[
          { href: href({ type: null, page: 1 }), label: "Everything", icon: Layers, active: !type },
          ...TYPES.map((t) => ({ href: href({ type: t.value, page: 1 }), label: t.label, icon: t.icon, active: type === t.value })),
        ]}
      />

      {items.length === 0 ? (
        <Card className="animate-rise">
          <EmptyState icon={Activity} title="Nothing recorded yet" description="Confirming sessions, editing prices and suspending clients all show up here." />
        </Card>
      ) : (
        <div className="flex flex-col gap-7">
          {[...groups.entries()].map(([label, list]) => (
            <section key={label} className="animate-rise">
              <h2 className="sticky top-[76px] z-10 mb-3 flex w-fit items-center gap-2 rounded-full border border-line bg-surface/90 px-3 py-1 text-[12.5px] font-semibold text-ink-2 shadow-[var(--shadow-card)] backdrop-blur">
                {label}
                <span className="rounded-full bg-sunken px-1.5 text-[11px] font-medium text-ink-3 tabular">{list.length}</span>
              </h2>
              <Card className="overflow-hidden">
                <ol className="stagger relative py-2">
                  <span aria-hidden className="absolute bottom-6 left-[37px] top-6 w-px bg-line sm:left-[45px]" />
                  {list.map((e) => {
                    const m = META[e.entityType] ?? FALLBACK;
                    const link = entityHref(e.entityType, e.entityId);
                    const body = (
                      <>
                        <span
                          className={cn(
                            "relative z-10 grid size-9 shrink-0 place-items-center rounded-full ring-4 ring-surface transition-transform duration-300 group-hover:scale-110",
                            m.tint,
                          )}
                        >
                          <m.icon className="size-4" strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] leading-snug text-ink">{e.summary}</p>
                          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-3">
                            <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                              {e.actor ? <Avatar name={e.actor.name} size={16} /> : null}
                              {e.actor?.name ?? "System"}
                            </span>
                            <span aria-hidden>·</span>
                            <span className="rounded-full bg-sunken px-2 py-px">{m.label}</span>
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5">
                          <time
                            dateTime={e.createdAt.toISOString()}
                            title={`${formatDateTime(e.createdAt, tz)} · ${formatRelative(e.createdAt)}`}
                            className="text-[12.5px] font-medium text-ink-2 tabular"
                          >
                            {formatTime(e.createdAt, tz)}
                          </time>
                          {link ? <ArrowUpRight className="row-nudge size-4 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" /> : null}
                        </div>
                      </>
                    );
                    const cls = "row-hover group relative flex gap-3 px-5 py-3.5 sm:gap-4 sm:px-7";
                    return (
                      <li key={e.id}>
                        {link ? (
                          <Link href={link} className={cls}>
                            {body}
                          </Link>
                        ) : (
                          <div className={cls}>{body}</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </Card>
            </section>
          ))}
          <Pagination className="rounded-full border bg-surface shadow-[var(--shadow-card)]" page={page} pageSize={PAGE_SIZE} total={total} hrefFor={(p) => href({ page: p })} />
        </div>
      )}
    </div>
  );
}
