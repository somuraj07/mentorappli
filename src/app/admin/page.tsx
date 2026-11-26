import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { AppointmentsTable } from "@/components/admin/appointments-table";
import { Stat } from "@/components/admin/stat";
import { bannerPrimary, bannerSecondary } from "@/components/home/sections";
import { ButtonLink } from "@/components/ui/button";
import { Avatar, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/primitives";
import { addMinutes, dateKeyInZone, wallClockToInstant } from "@/core/time/zoned";
import { formatDate, formatMoney, formatRelative, formatTime } from "@/lib/format";
import { isSuperAdmin, ROLE_LABEL, isRole } from "@/modules/identity/domain/role";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  const actor = await requirePortal("STAFF");
  const tz = actor.timezone;

  const today = dateKeyInZone(new Date(), tz);
  const dayStart = wallClockToInstant(today, 0, tz);
  const dayEnd = addMinutes(dayStart, 24 * 60);
  const superAdmin = isSuperAdmin(actor.role);
  const ago30 = addMinutes(new Date(), -30 * 24 * 60);
  const [o, platform, recentActivity] = await Promise.all([
    container().appointments.queries.adminOverview({ dayStart, dayEnd }),
    superAdmin ? container().stats.summary(ago30) : null,
    superAdmin ? container().audit.list({ page: 1, pageSize: 8 }) : null,
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Overview" description={`${formatDate(new Date(), tz)} · ${ROLE_LABEL[actor.role]}`} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="bg-banner flex flex-col justify-between gap-8 rounded-[22px] p-6 text-white shadow-[var(--shadow-pop)] sm:p-8">
          <div>
            <p className="text-[15px] text-white/85">Waiting for a response</p>
            <p className="mt-4 flex items-baseline gap-3">
              <span
                className="font-heading text-[56px] font-semibold leading-none tracking-[-0.03em] tabular sm:text-[72px]"
              >
                {o.pendingCount}
              </span>
              <span className="text-[16px] text-white/85">{o.pendingCount === 1 ? "request" : "requests"}</span>
            </p>
            <p className="mt-3 text-[14px] text-white/85">
              {o.oldestPendingAt ? `Oldest came in ${formatRelative(o.oldestPendingAt)}. Answer oldest first.` : "The queue is clear."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/requests" className={bannerPrimary}>
              {o.pendingCount ? "Open requests" : "View requests"}
            </Link>
            <Link href="/admin/appointments?status=CONFIRMED" className={bannerSecondary}>
              Upcoming sessions
            </Link>
          </div>
        </section>

        <dl className="divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface shadow-[var(--shadow-card)]">
          {[
            { label: "Confirmed, next 7 days", value: String(o.confirmedNext7Days) },
            { label: "Completed, last 30 days", value: String(o.completedLast30Days) },
            { label: "Billed, last 30 days", value: formatMoney(o.revenueLast30DaysMinor), hint: "Completed sessions only" },
          ].map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-4 px-6 py-5">
              <dt className="min-w-0">
                <span className="block text-[14px] text-ink-2">{row.label}</span>
                {row.hint ? <span className="mt-1 block text-[12px] text-ink-3">{row.hint}</span> : null}
              </dt>
              <dd className="font-heading text-[24px] font-semibold leading-none tracking-[-0.02em] tabular">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {platform && recentActivity ? (
        <section className="flex flex-col gap-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-[18px] tracking-[-0.01em]">Platform, last 30 days</h2>
              <p className="mt-1 text-[13px] text-ink-3">Only super admins see this</p>
            </div>
            <Link href="/admin/activity" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-2 hover:text-ink">
              Activity log <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Clients" value={platform.clients} hint={`+${platform.newClients} new`} />
            <Stat label="Booked value" value={formatMoney(platform.bookedRevenueMinor)} hint="Confirmed + completed" />
            <Stat label="Chat / call requests" value={`${platform.chatRequests} / ${platform.callRequests}`} />
            <Stat label="Chat messages" value={platform.messages} hint={`${platform.mentors} mentors · ${platform.admins} staff`} />
          </div>
          <Card className="overflow-hidden">
            <CardHeader title="Latest staff actions" />
            {recentActivity.items.length ? (
              <ol className="divide-y divide-line">
                {recentActivity.items.map((e) => (
                  <li key={e.id} className="px-4 py-3 text-[13.5px] sm:px-5">
                    <p className="leading-snug">{e.summary}</p>
                    <p className="mt-0.5 text-[12px] text-ink-3">
                      {e.actor?.name ?? "System"}
                      {e.actor && isRole(e.actor.role) ? ` · ${ROLE_LABEL[e.actor.role]}` : ""} · {formatRelative(e.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState title="No staff actions yet" />
            )}
          </Card>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Needs a response"
            description="Oldest first. Check availability, then confirm with a link or decline."
            action={
              o.pendingCount > o.recentRequests.length ? (
                <Link href="/admin/requests" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-2 hover:text-ink">
                  All {o.pendingCount} <ArrowRight className="size-3.5" />
                </Link>
              ) : null
            }
          />
          {o.recentRequests.length ? (
            <AppointmentsTable items={o.recentRequests} timeZone={tz} showRequestedAge />
          ) : (
            <EmptyState title="No pending requests" description="New requests from clients will land here." />
          )}
        </Card>

        <Card>
          <CardHeader title="Today" description={`${o.todaySessions.length} ${o.todaySessions.length === 1 ? "session" : "sessions"}`} />
          {o.todaySessions.length ? (
            <ol className="divide-y divide-line">
              {o.todaySessions.map((s) => {
                const live = s.scheduledStart! <= new Date() && new Date() < s.scheduledEnd!;
                return (
                  <li key={s.id}>
                    <Link href={`/admin/appointments/${s.id}`} className="flex gap-4 px-5 py-4 transition-colors hover:bg-sunken">
                      <div className="w-16 shrink-0 pt-0.5 text-[13px] tabular">
                        <p className="font-medium">{formatTime(s.scheduledStart!, tz)}</p>
                        <p className="text-ink-3">{s.durationMinutes}m</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium">{s.topic}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] text-ink-2">
                          <Avatar name={s.client.name} size={16} /> {s.client.name} → {s.consultant.name}
                        </p>
                      </div>
                      {live ? <span className="flex items-center gap-1.5 self-center text-[12px] text-success"><span className="size-1.5 rounded-full bg-success" />Live</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyState
              title="Nothing scheduled today"
              action={<ButtonLink href="/admin/appointments?status=CONFIRMED" variant="secondary" size="sm">Upcoming sessions</ButtonLink>}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
