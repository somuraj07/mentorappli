import { ArrowRight, CalendarClock, CheckCircle2, ChevronLeft, Clock, FileText, History, IndianRupee, Lock, Mail, MessageSquare, Phone, Siren, UserRound } from "lucide-react";
import Link from "next/link";
import { ConfirmedPanel } from "@/components/admin/confirmed-panel";
import { ScheduleForm } from "@/components/admin/schedule-form";
import { ReasonDialog } from "@/components/appointments/cancel-dialog";
import { StatusBadge } from "@/components/appointments/status-badge";
import { Timeline } from "@/components/appointments/timeline";
import { Avatar, Badge, Card, CardHeader, Detail, IconTitle } from "@/components/ui/primitives";
import { addMinutes, dateKeyInZone, minuteOfDayInZone } from "@/core/time/zoned";
import { formatDate, formatDateTime, formatMoney, formatRelative, formatTimeRange } from "@/lib/format";
import type { AppointmentDetail, TimelineEntry } from "@/modules/appointments/application/ports";
import { BookingPolicy } from "@/modules/appointments/domain/policy";
import { declineAppointment } from "@/modules/appointments/presentation/actions";
import { ageFrom } from "@/modules/identity/domain/profile";

const hhmm = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

/**
 * Review / confirm / run one appointment in the admin portal. Authorisation
 * happens in the page and again in every action.
 */
export function AppointmentManageView({
  a,
  timeline,
  timeZone,
  basePath,
  back,
}: {
  a: AppointmentDetail;
  timeline: TimelineEntry[];
  timeZone: string;
  basePath: string;
  back: { href: string; label: string };
}) {
  const tz = timeZone;
  const requestedEnd = addMinutes(a.requestedStart, a.durationMinutes);
  const basis = a.scheduledStart ?? a.requestedStart;
  const differentZones = a.client.timezone !== tz;

  const emergency = a.kind === "EMERGENCY";
  const offered = a.preferredStarts.length ? a.preferredStarts : emergency ? [] : [a.requestedStart];
  const schedule = {
    appointmentId: a.id,
    version: a.version,
    sessionMode: a.mode,
    kind: a.kind,
    options: offered.map((d) => ({ date: dateKeyInZone(d, tz), time: hhmm(minuteOfDayInZone(d, tz)), iso: d.toISOString() })),
    adminTimeZone: tz,
    clientTimeZone: a.client.timezone,
    durations: BookingPolicy.durations,
    basePath,
    defaults: {
      date: dateKeyInZone(basis, tz),
      time: hhmm(minuteOfDayInZone(basis, tz)),
      durationMinutes: a.durationMinutes,
      meetingProvider: a.meetingProvider ?? ("GOOGLE_MEET" as const),
      meetingUrl: a.meetingUrl ?? "",
      note: a.adminNote ?? "",
    },
  };

  return (
    <div className="mx-auto max-w-6xl">
      <Link href={back.href} className="group mb-6 inline-flex animate-rise items-center gap-1.5 rounded-full border border-line bg-surface py-1.5 pl-2 pr-3.5 text-[13px] text-ink-2 shadow-[var(--shadow-card)] transition-colors hover:border-line-strong hover:text-ink">
        <ChevronLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" /> {back.label}
      </Link>

      <header className="mb-6 flex animate-rise flex-col gap-3 sm:mb-8 [animation-delay:60ms]">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <StatusBadge status={a.status} />
          {emergency ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-danger px-2.5 py-0.5 text-[12px] font-semibold text-white">
              <Siren className="size-3.5" /> Emergency
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-3"><Clock className="size-3.5" />Requested {formatRelative(a.createdAt)}</span>
        </div>
        <h1 className="font-display break-words text-[28px] leading-[1.1] text-ink sm:text-[40px]">{a.topic}</h1>
        <ul className="flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
          {[
            { icon: a.mode === "CHAT" ? MessageSquare : Phone, label: a.mode === "CHAT" ? "Chat" : "Call" },
            { icon: UserRound, label: a.client.name },
            { icon: Clock, label: `${a.durationMinutes} min` },
            { icon: IndianRupee, label: formatMoney(a.priceMinor) },
          ].map((m) => (
            <li key={m.label} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1">
              <m.icon className="size-3.5 text-gold-ink" strokeWidth={1.75} />
              {m.label}
            </li>
          ))}
        </ul>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="stagger flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader className="px-4 py-4 sm:px-6 sm:py-5" title={<IconTitle icon={FileText}>Request</IconTitle>} />
            <dl className="divide-y divide-line px-4 sm:px-5">
              <Detail label={emergency ? "Asked for" : offered.length > 1 ? "Offered times" : "Asked for"}>
                {emergency ? (
                  <span className="font-medium text-danger">As soon as possible · requested {formatDateTime(a.requestedStart, tz)}</span>
                ) : offered.length > 1 ? (
                  <ol className="flex flex-col gap-1">
                    {offered.map((d, i) => (
                      <li key={d.toISOString()} className="tabular">
                        <span className="mr-2 text-ink-3">{i + 1}.</span>
                        {formatDate(d, tz)} · {formatTimeRange(d, addMinutes(d, a.durationMinutes), tz)}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <span className="tabular">{formatDate(a.requestedStart, tz)} · {formatTimeRange(a.requestedStart, requestedEnd, tz)}</span>
                )}
                {!emergency && differentZones ? (
                  <span className="mt-0.5 block text-[12.5px] text-ink-3">
                    Client&apos;s time: {formatDateTime(a.requestedStart, a.client.timezone)} ({a.client.timezone.replace(/_/g, " ")})
                  </span>
                ) : null}
              </Detail>
              {a.scheduledStart ? (
                <Detail label="Scheduled">
                  <span className="tabular">{formatDate(a.scheduledStart, tz)} · {formatTimeRange(a.scheduledStart, a.scheduledEnd!, tz)}</span>
                </Detail>
              ) : null}
              <Detail label="Client notes">
                {a.details ? <p className="whitespace-pre-line leading-relaxed">{a.details}</p> : <span className="text-ink-3">None</span>}
              </Detail>
              {a.closingReason ? <Detail label="Reason">{a.closingReason}</Detail> : null}
            </dl>
          </Card>

          {a.payment ? <PaymentCard payment={a.payment} timeZone={tz} /> : null}

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader className="px-4 py-4 sm:px-6 sm:py-5" title={<IconTitle icon={UserRound}>Client</IconTitle>} />
              <div className="flex min-w-0 flex-col gap-3 px-4 py-4 text-sm sm:px-5">
                <div className="flex items-center gap-3">
                  <Avatar name={a.client.name} size={44} />
                  <div className="min-w-0">
                    <p className="font-medium">{a.client.name}</p>
                    <p className="text-[12.5px] text-ink-3">{a.client.timezone.replace(/_/g, " ")}</p>
                  </div>
                </div>
                <a href={`mailto:${a.client.email}`} className="inline-flex min-w-0 items-center gap-2 break-all text-ink-2 transition-colors hover:text-accent-strong">
                  <Mail className="size-3.5" /> {a.client.email}
                </a>
                {a.client.phone ? (
                  <a href={`tel:${a.client.phone}`} className="inline-flex items-center gap-2 text-ink-2 transition-colors hover:text-accent-strong">
                    <Phone className="size-3.5" /> {a.client.phone}
                  </a>
                ) : null}
                <ClientProfileFacts client={a.client} />
              </div>
            </Card>

            <Card>
              <CardHeader className="px-4 py-4 sm:px-6 sm:py-5" title={<IconTitle icon={History}>History</IconTitle>} />
              <div className="px-5 py-4">
                <Timeline entries={timeline} timeZone={tz} audience="admin" />
              </div>
            </Card>
          </div>
        </div>

        <aside className="order-first animate-rise lg:order-none lg:sticky lg:top-20 lg:self-start [animation-delay:160ms]">
          <Card className="overflow-hidden">
            <div aria-hidden className={`h-1 ${a.status === "PENDING" ? (emergency ? "bg-danger" : "bg-gold") : a.status === "CONFIRMED" ? "bg-success" : "bg-line-strong"}`} />
            {a.status === "PENDING" ? (
              <>
                <CardHeader
                  className="px-4 py-4 sm:px-6 sm:py-5"
                  title={<IconTitle icon={emergency ? Siren : CalendarClock}>{emergency ? `Emergency ${a.mode === "CHAT" ? "chat" : "call"}` : a.mode === "CHAT" ? "Confirm this chat" : "Confirm this call"}</IconTitle>}
                  description={
                    emergency
                      ? "The client wants to talk now. Accept to start straight away, or decline for a full refund."
                      : offered.length > 1
                        ? "Pick one of the client's times, or set another."
                        : a.mode === "CHAT"
                          ? "Adjust the time if needed. The chat room opens automatically."
                          : "Adjust the time if needed, then send the meeting link."
                  }
                />
                <div className="px-4 py-5 sm:px-5">
                  <ScheduleForm {...schedule} mode="confirm" />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
                  <p className="text-[12.5px] text-ink-3">Can&apos;t make it work?</p>
                  <ReasonDialog
                    appointmentId={a.id}
                    version={a.version}
                    action={declineAppointment}
                    triggerLabel="Decline"
                    title="Decline this request?"
                    description="The client sees your reason. Suggesting an alternative helps them rebook."
                    confirmLabel="Decline request"
                    reasonRequired
                    reasonLabel="Reason shown to the client"
                  />
                </div>
              </>
            ) : a.status === "CONFIRMED" ? (
              <>
                <CardHeader className="px-4 py-4 sm:px-6 sm:py-5" title={<IconTitle icon={CheckCircle2}>Confirmed</IconTitle>} description={`${formatDate(a.scheduledStart!, tz)} · ${formatTimeRange(a.scheduledStart!, a.scheduledEnd!, tz)}`} />
                <div className="px-5 py-5">
                  <ConfirmedPanel
                    schedule={schedule}
                    meeting={a.mode === "CALL" && a.meetingUrl && a.meetingProvider ? { provider: a.meetingProvider, url: a.meetingUrl } : null}
                    started={a.scheduledStart! <= new Date()}
                  />
                </div>
              </>
            ) : (
              <>
                <CardHeader className="px-4 py-4 sm:px-6 sm:py-5" title={<IconTitle icon={Lock}>Closed</IconTitle>} />
                <p className="px-5 py-5 text-sm text-ink-2">
                  This appointment is {a.status.toLowerCase()} and can no longer be changed.
                  {a.status === "COMPLETED" && a.meetingUrl ? " The meeting link is kept in the history for reference." : ""}
                </p>
                {a.mode === "CHAT" ? (
                  <div className="px-5 pb-5">
                    <Link href={`${basePath}/chats/${a.id}`} className="group inline-flex items-center gap-1 text-[13px] font-medium text-accent-strong">
                      Read the chat transcript <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                ) : null}
              </>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

function ClientProfileFacts({ client: c }: { client: AppointmentDetail["client"] }) {
  const place = [c.city, c.state, c.country].filter(Boolean).join(", ");
  const facts: [string, string | null][] = [
    ["Age", c.dateOfBirth ? `${ageFrom(c.dateOfBirth)} years` : null],
    ["Gender", c.gender],
    ["Profession", c.profession],
    ["Religion", c.religion],
    ["Lives in", place || null],
  ];
  const shown = facts.filter(([, v]) => v);
  if (!shown.length) return <p className="text-[12.5px] text-ink-3">No profile details shared yet.</p>;
  return (
    <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-[13px]">
      {shown.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[11.5px] text-ink-3">{k}</dt>
          <dd className="truncate font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function PaymentCard({ payment: p, timeZone }: { payment: NonNullable<AppointmentDetail["payment"]>; timeZone: string }) {
  return (
    <Card>
      <CardHeader
        className="px-4 py-4 sm:px-6 sm:py-5"
        title={<IconTitle icon={IndianRupee}>Payment</IconTitle>}
        action={
          p.refundStatus === "REQUIRED" ? (
            <Badge tone="warning">Refund due</Badge>
          ) : p.refundStatus === "REFUNDED" ? (
            <Badge>Refunded</Badge>
          ) : (
            <Badge tone="success">Paid via UPI</Badge>
          )
        }
      />
      <dl className="divide-y divide-line px-5">
        <Detail label="Received">
          <span className="font-display text-[20px] leading-none tabular">{formatMoney(p.paidAmountMinor ?? p.amountMinor)}</span>
          {p.paidAt ? <span className="ml-2 text-[12.5px] text-ink-3">{formatDateTime(p.paidAt, timeZone)}</span> : null}
        </Detail>
        {p.utr ? (
          <Detail label="UTR">
            <span className="font-mono text-[13px]">{p.utr}</span>
          </Detail>
        ) : null}
      </dl>
    </Card>
  );
}
