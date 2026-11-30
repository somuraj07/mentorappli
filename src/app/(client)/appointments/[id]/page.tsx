import type { Metadata } from "next";
import { CalendarClock, ChevronLeft, MessageSquare, Siren } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReasonDialog } from "@/components/appointments/cancel-dialog";
import { MeetingLinkBlock } from "@/components/appointments/meeting-link-block";
import { AutoRefresh } from "@/components/appointments/auto-refresh";
import { SessionTimeCard } from "@/components/appointments/session-time-card";
import { KindBadge, StatusBadge } from "@/components/appointments/status-badge";
import { Timeline } from "@/components/appointments/timeline";
import { ButtonLink } from "@/components/ui/button";
import { Alert, Card, CardHeader, Detail } from "@/components/ui/primitives";
import { addMinutes } from "@/core/time/zoned";
import { formatDate, formatMoney, formatTime, formatTimeRange } from "@/lib/format";
import { cancelMyAppointment } from "@/modules/appointments/presentation/actions";
import { BookingPolicy } from "@/modules/appointments/domain/policy";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Session" };

export default async function AppointmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ requested?: string; paid?: string }>;
}) {
  const actor = await requirePortal("USER");
  const [{ id }, { requested, paid }] = await Promise.all([params, searchParams]);
  const { queries } = container().appointments;

  const [appointment, timeline] = await Promise.all([queries.getForClient(actor.id, id), queries.timeline(id)]);
  if (!appointment) notFound();

  const tz = actor.timezone;
  const start = appointment.scheduledStart ?? appointment.requestedStart;
  const end = appointment.scheduledEnd ?? addMinutes(start, appointment.durationMinutes);
  const confirmed = appointment.status === "CONFIRMED";
  const emergency = appointment.kind === "EMERGENCY";
  const offered = appointment.preferredStarts.length ? appointment.preferredStarts : [appointment.requestedStart];
  // "Adjusted" only when the mentor picked a time the client didn't offer.
  const changedTime = confirmed && !emergency && !offered.some((d) => d.getTime() === appointment.scheduledStart!.getTime());

  const cancelCutoff = confirmed ? addMinutes(appointment.scheduledStart!, -BookingPolicy.clientCancelCutoffMinutes) : null;
  const canCancel = appointment.status === "PENDING" || (confirmed && cancelCutoff! > new Date());

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/appointments" className="mb-6 inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink">
        <ChevronLeft className="size-3.5" /> My sessions
      </Link>

      {(requested || paid) && appointment.status === "PENDING" ? (
        <Alert tone="success" title={paid ? `Payment of ${formatMoney(appointment.payment?.paidAmountMinor ?? appointment.priceMinor)} received · Request sent` : "Request sent"} className="mb-6">
          {emergency
            ? "Your mentor has been alerted. Keep this page open: it updates when they accept."
            : `Your mentor will pick one of your times and confirm. You'll get a notification${appointment.mode === "CALL" ? " and an email with the meeting link" : " and the chat room opens before your session"}.`}
        </Alert>
      ) : null}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={appointment.status} audience="client" />
            <KindBadge kind={appointment.kind} />
          </span>
          <h1 className="mt-3 font-display text-[30px] font-medium leading-[1.06] sm:text-[40px]">{appointment.topic}</h1>
          <p className="mt-2 text-[15px] text-ink-2">
            {appointment.mode === "CHAT" ? "Chat" : "Call"} · {appointment.durationMinutes} min · {formatMoney(appointment.priceMinor)}
          </p>
        </div>
        {canCancel ? (
          <ReasonDialog
            appointmentId={appointment.id}
            action={cancelMyAppointment}
            triggerLabel={appointment.status === "PENDING" ? "Withdraw request" : "Cancel session"}
            triggerVariant="secondary"
            title={appointment.status === "PENDING" ? "Withdraw this request?" : "Cancel this session?"}
            description={
              confirmed
                ? "Your mentor's time will be released. This can't be undone."
                : "Our team will stop working on it. You can request again any time."
            }
            confirmLabel={appointment.status === "PENDING" ? "Withdraw" : "Cancel session"}
          />
        ) : null}
      </header>

      <div className="mt-8 grid gap-6">
        {confirmed || appointment.status === "COMPLETED" ? (
          <SessionTimeCard
            start={appointment.scheduledStart!}
            end={appointment.scheduledEnd!}
            timeZone={tz}
            emergency={emergency}
            label={appointment.status === "COMPLETED" ? "Completed" : emergency ? "Emergency · accepted" : "Confirmed by your mentor"}
          />
        ) : appointment.status === "PENDING" ? (
          emergency ? (
            <section className="relative isolate overflow-hidden rounded-[28px] bg-[linear-gradient(150deg,#7c1d14,#b13626)] p-6 text-white shadow-[var(--shadow-pop)] sm:p-7">
              <AutoRefresh seconds={10} />
              <span aria-hidden className="grain absolute inset-0 -z-10" />
              <div className="flex items-center gap-4">
                <span className="relative grid size-14 shrink-0 place-items-center rounded-full bg-white/15">
                  <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-white/20 motion-reduce:hidden" />
                  <Siren className="size-7" />
                </span>
                <div>
                  <p className="font-display text-[24px] font-medium leading-tight sm:text-[28px]">Waiting for your mentor</p>
                  <p className="mt-1 text-[14px] text-white/85">They&apos;ve had an urgent alert. Your session starts the moment they accept.</p>
                </div>
              </div>
            </section>
          ) : (
            <section className="rounded-[28px] border border-gold/30 bg-[linear-gradient(120deg,#f2e9d6,#fbfaf6_60%)] p-5 shadow-[var(--shadow-card)] sm:p-6">
              <p className="flex items-center gap-2 font-display text-[20px] font-medium">
                <CalendarClock className="size-5 text-gold-ink" /> Times you offered
              </p>
              <p className="mt-1 text-[13.5px] text-ink-2">Your mentor will confirm one of these. You&apos;ll be notified straight away.</p>
              <ol className="mt-4 grid gap-2 sm:grid-cols-3">
                {offered.map((d, i) => (
                  <li key={d.toISOString()} className="flex items-center gap-3 rounded-[16px] border border-gold/30 bg-surface px-3.5 py-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold text-[12px] font-bold text-white">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold">{formatDate(d, tz)}</span>
                      <span className="block text-[12.5px] text-ink-2 tabular">{formatTime(d, tz)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )
        ) : (
          <p className="text-[14px] text-ink-2">
            {formatDate(start, tz)} · {formatTimeRange(start, end, tz)}
          </p>
        )}

        {appointment.mode === "CHAT" && appointment.status !== "PENDING" && appointment.status !== "DECLINED" ? (
          <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[15px] font-semibold">{confirmed ? "Chat room" : "Chat history"}</h2>
              <p className="mt-0.5 text-[13px] text-ink-2">
                {confirmed
                  ? `Opens 15 minutes before your session and stays open 30 minutes after it ends.`
                  : "Read the conversation from this session."}
              </p>
              {confirmed && appointment.adminNote ? (
                <p className="mt-3 rounded-[var(--radius-md)] bg-sunken px-3 py-2 text-[13px]">
                  <span className="text-ink-3">Note from our team: </span>
                  {appointment.adminNote}
                </p>
              ) : null}
            </div>
            <ButtonLink href={`/appointments/${appointment.id}/chat`} variant={confirmed ? "accent" : "secondary"} size="lg">
              <MessageSquare /> {confirmed ? "Open chat" : "View chat"}
            </ButtonLink>
          </Card>
        ) : null}

        {confirmed && appointment.mode === "CALL" && appointment.meetingUrl && appointment.meetingProvider ? (
          <Card className="p-5">
            <h2 className="mb-3 text-[15px] font-semibold">Join the call</h2>
            <MeetingLinkBlock provider={appointment.meetingProvider} url={appointment.meetingUrl} />
            {changedTime ? (
              <p className="mt-3 text-[13px] text-ink-2">
                Note: your mentor set a different time from the ones you offered, to fit their calendar.
              </p>
            ) : null}
            {appointment.adminNote ? (
              <div className="mt-4 rounded-[var(--radius-md)] bg-sunken px-4 py-3 text-[13.5px] leading-relaxed">
                <p className="mb-1 text-[12px] font-medium text-ink-3">Note from your mentor</p>
                {appointment.adminNote}
              </div>
            ) : null}
            {cancelCutoff && !canCancel ? (
              <p className="mt-3 text-[12.5px] text-ink-3">
                Online cancellation closes {BookingPolicy.clientCancelCutoffMinutes / 60} hours before start.
              </p>
            ) : null}
          </Card>
        ) : null}

        {appointment.status === "DECLINED" && appointment.closingReason ? (
          <Alert tone="danger" title="Why this wasn't accepted">
            {appointment.closingReason}
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
          <Card>
            <CardHeader title="Details" />
            <dl className="divide-y divide-line px-5">
              <Detail label="Type">
                {emergency ? "Emergency · " : "Standard · "}
                {appointment.mode === "CHAT" ? "Chat (in app)" : "Call (video link)"}
              </Detail>
              <Detail label="Length">{appointment.durationMinutes} minutes</Detail>
              <Detail label="Fee">{formatMoney(appointment.priceMinor)}</Detail>
              {changedTime ? (
                <Detail label="You offered">
                  {offered.map((d) => (
                    <span key={d.toISOString()} className="block tabular">
                      {formatDate(d, tz)} · {formatTimeRange(d, addMinutes(d, appointment.durationMinutes), tz)}
                    </span>
                  ))}
                </Detail>
              ) : null}
              {appointment.details ? <Detail label="Your notes"><p className="whitespace-pre-line">{appointment.details}</p></Detail> : null}
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 text-[13px] font-medium text-ink-3">History</h2>
            <Timeline entries={timeline} timeZone={tz} audience="client" />
          </Card>
        </div>

        {["COMPLETED", "DECLINED", "CANCELLED"].includes(appointment.status) ? (
          <div className="flex justify-center pt-2">
            <ButtonLink href={`/book?mode=${appointment.mode}`} variant="secondary">
              Book another session
            </ButtonLink>
          </div>
        ) : null}
      </div>
    </div>
  );
}
