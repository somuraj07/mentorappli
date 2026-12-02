import type { Metadata } from "next";
import { Activity, ArrowRight, ArrowUpRight, CalendarCheck, CalendarDays, CalendarOff, IndianRupee, Inbox, MessagesSquare, Users } from "lucide-react";
import Link from "next/link";
import { AppointmentsTable } from "@/components/admin/appointments-table";
import { Stat } from "@/components/admin/stat";
import { bannerPrimary, bannerSecondary } from "@/components/home/sections";
import { ButtonLink } from "@/components/ui/button";
import { Alert, Avatar, Card, CardHeader, EmptyState, IconTitle } from "@/components/ui/primitives";
import { addMinutes, dateKeyInZone, wallClockToInstant } from "@/core/time/zoned";
import { formatDate, formatMoney, formatRelative, formatTime } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Overview" };

function greeting(tz: string) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(new Date()));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const linkQuiet =
  "inline-flex items-center gap-1 text-[13px] font-medium text-ink-2 transition-colors hover:text-accent-strong [&_svg]:transition-transform hover:[&_svg]:translate-x-0.5";

export default async function AdminOverviewPage() {
  const actor = await requirePortal("ADMIN");
  const tz = actor.timezone;

  const today = dateKeyInZone(new Date(), tz);
  const dayStart = wallClockToInstant(today, 0, tz);
  const dayEnd = addMinutes(dayStart, 24 * 60);
  const ago30 = addMinutes(new Date(), -30 * 24 * 60);
  const [o, platform, recentActivity, practice] = await Promise.all([
    container().appointments.queries.adminOverview({ dayStart, dayEnd }),
    container().stats.summary(ago30),
    container().audit.list({ page: 1, pageSize: 6 }),
    container().practice.repo.get(),
  ]);

  const firstName = actor.name?.split(" ")[0] ?? "";
  const now = new Date();

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      {/* Greeting */}
      <header className="flex animate-rise flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[13px] text-gold-ink">
            <span aria-hidden className="h-px w-6 bg-gold" />
            {formatDate(now, tz)}
          </p>
          <h1 className="font-display mt-3 text-[32px] leading-[1.05] text-ink sm:text-[46px]">
            {greeting(tz)}
            {firstName ? <>, <em className="text-accent-strong">{firstName}</em></> : null}
          </h1>
          <p className="mt-3 max-w-lg text-[14.5px] leading-relaxed text-ink-2">
            {o.pendingCount
              ? `${o.pendingCount} ${o.pendingCount === 1 ? "person is" : "people are"} waiting to hear from you, and ${o.todaySessions.length || "no"} ${o.todaySessions.length === 1 ? "session is" : "sessions are"} on the calendar today.`
              : `Your queue is clear. ${o.todaySessions.length || "No"} ${o.todaySessions.length === 1 ? "session" : "sessions"} on the calendar today.`}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <ButtonLink href="/admin/settings" variant="secondary" size="sm">
            Prices &amp; hours
          </ButtonLink>
        </div>
      </header>

      {!practice.isActive ? (
        <Alert tone="warning">
          Bookings are closed, so clients can&apos;t request sessions.{" "}
          <Link href="/admin/settings" className="font-medium underline">
            {practice.availability.length ? "Open bookings" : "Set your prices and hours"}
          </Link>
        </Alert>
      ) : null}

      {/* Hero + at a glance */}
      <div className="stagger grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className="bg-banner gold-edge relative isolate flex min-h-[260px] flex-col justify-between gap-8 overflow-hidden rounded-[24px] p-6 sm:min-h-[300px] sm:gap-10 sm:rounded-[28px] sm:p-7 text-white shadow-[var(--shadow-pop)] sm:p-9">
          <svg aria-hidden viewBox="0 0 200 200" className="pointer-events-none absolute -right-10 -bottom-14 -z-10 size-[300px] text-white/[0.06]">
            <g fill="none" stroke="currentColor" strokeWidth="1">
              {[90, 72, 54, 36, 18].map((r) => (
                <circle key={r} cx="100" cy="100" r={r} />
              ))}
            </g>
          </svg>

          <div>
            <p className="flex items-center gap-2 text-[13px] text-gold-light">
              <span aria-hidden className="relative flex size-1.5">{o.pendingCount ? <span className="absolute inset-0 animate-ping rounded-full bg-gold-light/70" /> : null}<span className="relative size-1.5 rounded-full bg-gold-light" /></span>
              Waiting for a response
            </p>
            <p className="mt-6 flex items-baseline gap-4">
              <span className="font-display text-[72px] leading-[0.85] tabular sm:text-[112px]">{o.pendingCount}</span>
              <span className="text-[16px] text-white/80">{o.pendingCount === 1 ? "request" : "requests"}</span>
            </p>
            <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-white/75">
              {o.oldestPendingAt ? `The oldest came in ${formatRelative(o.oldestPendingAt)}. Answer oldest first.` : "Nothing waiting. New requests will appear here."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/requests" className={bannerPrimary}>
              {o.pendingCount ? "Open requests" : "View requests"} <ArrowRight />
            </Link>
            <Link href="/admin/appointments?status=CONFIRMED" className={bannerSecondary}>
              Upcoming sessions
            </Link>
          </div>
        </section>

        <section className="flex flex-col rounded-[24px] border border-line bg-surface p-1.5 sm:rounded-[28px] sm:p-2 shadow-[var(--shadow-card)]">
          <h2 className="px-5 pb-1 pt-5 text-[13px] font-medium text-ink-3">At a glance</h2>
          <dl className="stagger flex flex-1 flex-col">
            {[
              { label: "Confirmed", sub: "Next 7 days", value: String(o.confirmedNext7Days), href: "/admin/appointments?status=CONFIRMED" },
              { label: "Completed", sub: "Last 30 days", value: String(o.completedLast30Days), href: "/admin/appointments?status=COMPLETED" },
              { label: "Billed", sub: "Completed sessions, last 30 days", value: formatMoney(o.revenueLast30DaysMinor), href: "/admin/payments" },
            ].map((row, i) => (
              <div key={row.label} className="flex flex-1">
                <Link
                  href={row.href}
                  className="group flex flex-1 items-center justify-between gap-3 rounded-[20px] px-4 py-3.5 sm:gap-4 sm:px-5 sm:py-4 transition-colors hover:bg-paper"
                >
                  <dt className="flex min-w-0 items-center gap-4">
                    <span className="font-display w-5 text-[15px] text-gold tabular">{`0${i + 1}`}</span>
                    <span className="min-w-0">
                      <span className="block text-[14.5px] font-medium text-ink">{row.label}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-ink-3">{row.sub}</span>
                    </span>
                  </dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-display text-[24px] leading-none tabular sm:text-[30px]">{row.value}</span>
                    <ArrowUpRight className="size-4 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </dd>
                </Link>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* Last 30 days */}
      <section className="flex flex-col gap-4">
        <SectionTitle title="The last 30 days" action={<Link href="/admin/activity" className={linkQuiet}>Activity log <ArrowRight className="size-3.5" /></Link>} />
        <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="Clients" icon={Users} value={platform.clients} hint={`+${platform.newClients} new this month`} />
          <Stat label="Booked value" icon={IndianRupee} value={formatMoney(platform.bookedRevenueMinor)} hint="Confirmed + completed" emphasis />
          <Stat label="Chat / call requests" icon={CalendarCheck} value={`${platform.chatRequests} / ${platform.callRequests}`} hint="Requests received" />
          <Stat label="Chat messages" icon={MessagesSquare} value={platform.messages} hint="Sent and received" />
        </div>
      </section>

      {/* Work */}
      <div className="stagger grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="overflow-hidden">
          <CardHeader
            className="px-4 py-4 sm:px-6 sm:py-5"
            title={<IconTitle icon={Inbox}>Needs a response</IconTitle>}
            description="Oldest first. Check availability, then confirm with a link or decline."
            action={
              o.pendingCount > o.recentRequests.length ? (
                <Link href="/admin/requests" className={linkQuiet}>
                  All {o.pendingCount} <ArrowRight className="size-3.5" />
                </Link>
              ) : null
            }
          />
          {o.recentRequests.length ? (
            <AppointmentsTable items={o.recentRequests} timeZone={tz} showRequestedAge />
          ) : (
            <EmptyState icon={Inbox} title="No pending requests" description="New requests from clients will land here." />
          )}
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="overflow-hidden">
            <CardHeader
              className="px-4 py-4 sm:px-6 sm:py-5"
              title={<IconTitle icon={CalendarDays}>Today</IconTitle>}
              description={`${o.todaySessions.length} ${o.todaySessions.length === 1 ? "session" : "sessions"} scheduled`}
            />
            {o.todaySessions.length ? (
              <ol className="stagger relative px-3 py-3">
                <span aria-hidden className="absolute bottom-6 left-[100px] top-6 w-px bg-line" />
                {o.todaySessions.map((s) => {
                  const live = s.scheduledStart! <= now && now < s.scheduledEnd!;
                  const past = s.scheduledEnd! <= now;
                  return (
                    <li key={s.id}>
                      <Link
                        href={`/admin/appointments/${s.id}`}
                        className="group relative flex items-start gap-4 rounded-[16px] px-3 py-3 transition-colors hover:bg-paper"
                      >
                        <div className={`w-14 shrink-0 pt-0.5 text-right text-[13px] tabular ${past ? "text-ink-3" : ""}`}>
                          <p className="font-medium">{formatTime(s.scheduledStart!, tz)}</p>
                          <p className="text-[12px] text-ink-3">{s.durationMinutes} min</p>
                        </div>
                        <span
                          aria-hidden
                          className={`relative z-10 mt-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-surface group-hover:ring-paper ${
                            live ? "animate-breathe bg-success" : past ? "bg-line-strong" : "bg-gold"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-[14px] font-medium ${past ? "text-ink-2" : ""}`}>{s.topic}</p>
                          <p className="mt-1 flex items-center gap-1.5 truncate text-[12.5px] text-ink-2">
                            <Avatar name={s.client.name} size={18} /> {s.client.name}
                          </p>
                        </div>
                        {live ? (
                          <span className="self-center rounded-full bg-success-soft px-2 py-0.5 text-[11.5px] font-medium text-success">Live</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyState
                icon={CalendarOff}
                title="Nothing scheduled today"
                action={<ButtonLink href="/admin/appointments?status=CONFIRMED" variant="secondary" size="sm">Upcoming sessions</ButtonLink>}
              />
            )}
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              className="px-4 py-4 sm:px-6 sm:py-5"
              title={<IconTitle icon={Activity}>Recent activity</IconTitle>}
              action={<Link href="/admin/activity" className={linkQuiet}>See all <ArrowRight className="size-3.5" /></Link>}
            />
            {recentActivity.items.length ? (
              <ol className="stagger px-4 py-4 sm:px-6">
                {recentActivity.items.map((e, i) => (
                  <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < recentActivity.items.length - 1 ? (
                      <span aria-hidden className="absolute bottom-0 left-[3px] top-3 w-px bg-line" />
                    ) : null}
                    <span aria-hidden className="mt-[7px] size-[7px] shrink-0 rounded-full border border-gold bg-surface" />
                    <div className="min-w-0">
                      <p className="text-[13.5px] leading-snug text-ink">{e.summary}</p>
                      <p className="mt-1 text-[12px] text-ink-3">
                        {e.actor?.name ?? "System"} · {formatRelative(e.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState icon={Activity} title="Nothing yet" />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="font-display text-[24px] leading-none text-ink">{title}</h2>
      {action}
    </div>
  );
}
