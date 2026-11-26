import { ArrowUpRight, MessageSquare, Video } from "lucide-react";
import Link from "next/link";
import { MEETING_PROVIDER_LABEL } from "@/modules/appointments/domain/meeting-link";
import type { AppointmentListItem } from "@/modules/appointments/application/ports";
import { formatDate, formatTimeRange, formatRelative } from "@/lib/format";
import { Avatar } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

const joinBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-accent-strong transition-colors hover:bg-white/90 [&_svg]:size-4";

/** The client's next confirmed session as the green banner at the top of the dashboard. */
export function NextSessionCard({ appointment, timeZone }: { appointment: AppointmentListItem; timeZone: string }) {
  const start = appointment.scheduledStart!;
  const end = appointment.scheduledEnd!;
  const startsSoon = start.getTime() - Date.now() < 15 * 60_000;
  const mode = appointment.mode === "CHAT" ? "Chat" : "Call";

  return (
    <article className="bg-banner overflow-hidden rounded-[22px] text-white shadow-[var(--shadow-pop)]">
      <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="min-w-0">
          <p className="flex items-center gap-3 text-[14px] text-white/85">
            <span>Your next {mode.toLowerCase()}</span>
            <span aria-hidden className="size-1 rounded-full bg-white/60" />
            <span className={cn(startsSoon && "rounded-full bg-white px-2 py-0.5 font-semibold text-accent-strong")}>{formatRelative(start)}</span>
          </p>
          <p className="mt-3 font-heading text-[32px] font-semibold leading-none tracking-[-0.03em] tabular sm:text-[44px]">
            {formatTimeRange(start, end, timeZone)}
          </p>
          <p className="mt-2 text-[15px] text-white/85">{formatDate(start, timeZone)}</p>

          <div className="mt-6 flex items-center gap-3 border-t border-white/15 pt-5">
            <Avatar name={appointment.consultant.name} src={appointment.consultant.avatarUrl} size={40} className="ring-2 ring-white/40" />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold">{appointment.topic}</p>
              <p className="truncate text-[13px] text-white/80">
                {mode} with {appointment.consultant.name}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
          {appointment.mode === "CHAT" ? (
            <Link href={`/appointments/${appointment.id}/chat`} className={joinBtn}>
              <MessageSquare /> Open chat
            </Link>
          ) : appointment.meetingUrl ? (
            <a href={appointment.meetingUrl} target="_blank" rel="noreferrer" className={joinBtn}>
              <Video /> Join {appointment.meetingProvider ? MEETING_PROVIDER_LABEL[appointment.meetingProvider] : "call"}
              <ArrowUpRight className="!size-3.5 opacity-60" />
            </a>
          ) : null}
          <Link
            href={`/appointments/${appointment.id}`}
            className="inline-flex h-11 items-center justify-center rounded-full border border-white/60 px-5 text-[14px] font-medium text-white transition-colors hover:bg-white/10"
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
