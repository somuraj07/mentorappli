import type { Metadata } from "next";
import { ChevronLeft, MessageSquare } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReasonDialog } from "@/components/appointments/cancel-dialog";
import { MeetingLinkBlock } from "@/components/appointments/meeting-link-block";
import { StatusBadge } from "@/components/appointments/status-badge";
import { Timeline } from "@/components/appointments/timeline";
import { ButtonLink } from "@/components/ui/button";
import { Alert, Avatar, Card, CardHeader, Detail } from "@/components/ui/primitives";
import { addMinutes } from "@/core/time/zoned";
import { formatDate, formatMoney, formatTimeRange } from "@/lib/format";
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
  const changedTime = confirmed && appointment.scheduledStart!.getTime() !== appointment.requestedStart.getTime();

  const cancelCutoff = confirmed ? addMinutes(appointment.scheduledStart!, -BookingPolicy.clientCancelCutoffMinutes) : null;
  const canCancel = appointment.status === "PENDING" || (confirmed && cancelCutoff! > new Date());

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/appointments" className="mb-6 inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink">
        <ChevronLeft className="size-3.5" /> My sessions
      </Link>

      {(requested || paid) && appointment.status === "PENDING" ? (
        <Alert tone="success" title={paid ? `Payment of ${formatMoney(appointment.payment?.paidAmountMinor ?? appointment.priceMinor)} received · Request sent` : "Request sent"} className="mb-6">
          Our team will check {appointment.consultant.name.split(" ")[0]}&apos;s calendar and confirm. You&apos;ll get a
          notification{appointment.mode === "CALL" ? " and an email with the meeting link" : " and the chat room opens before your session"}.
        </Alert>
      ) : null}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <StatusBadge status={appointment.status} audience="client" />
          <h1 className="mt-3 font-serif text-[28px] leading-[1.08] tracking-[-0.01em] sm:text-[36px]">{appointment.topic}</h1>
          <p className="mt-2 text-[15px] text-ink-2">
            {formatDate(start, tz)} · {formatTimeRange(start, end, tz)}
            {appointment.status === "PENDING" ? " (requested)" : ""}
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
                ? "The mentor's time will be released. This can't be undone."
                : "Our team will stop working on it. You can request again any time."
            }
            confirmLabel={appointment.status === "PENDING" ? "Withdraw" : "Cancel session"}
          />
        ) : null}
      </header>

      <div className="mt-8 grid gap-6">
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
                Note: the time was adjusted from your request to fit the consultant&apos;s calendar.
              </p>
            ) : null}
            {appointment.adminNote ? (
              <div className="mt-4 rounded-[var(--radius-md)] bg-sunken px-4 py-3 text-[13.5px] leading-relaxed">
                <p className="mb-1 text-[12px] font-medium text-ink-3">Note from our team</p>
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
              <Detail label="Mentor">
                <Link href={`/consultants/${appointment.consultant.slug}`} className="inline-flex items-center gap-2 hover:underline">
                  <Avatar name={appointment.consultant.name} src={appointment.consultant.avatarUrl} size={22} />
                  {appointment.consultant.name}
                </Link>
              </Detail>
              <Detail label="Type">{appointment.mode === "CHAT" ? "Chat (in app)" : "Call (video link)"}</Detail>
              <Detail label="Length">{appointment.durationMinutes} minutes</Detail>
              <Detail label="Fee">{formatMoney(appointment.priceMinor)}</Detail>
              {changedTime ? (
                <Detail label="You asked for">
                  {formatDate(appointment.requestedStart, tz)} ·{" "}
                  {formatTimeRange(appointment.requestedStart, addMinutes(appointment.requestedStart, appointment.durationMinutes), tz)}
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
            <ButtonLink href={`/consultants/${appointment.consultant.slug}`} variant="secondary">
              Book with {appointment.consultant.name.split(" ")[0]} again
            </ButtonLink>
          </div>
        ) : null}
      </div>
    </div>
  );
}
