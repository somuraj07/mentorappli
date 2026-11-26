import { ChevronRight, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import type { AppointmentListItem } from "@/modules/appointments/application/ports";
import { formatTimeRange, formatTime } from "@/lib/format";
import { addMinutes } from "@/core/time/zoned";
import { StatusBadge } from "./status-badge";

function DateBlock({ date, timeZone }: { date: Date; timeZone: string }) {
  const parts = new Intl.DateTimeFormat("en-IN", { timeZone, day: "numeric", month: "short", weekday: "short" }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value;
  return (
    <div className="flex w-14 shrink-0 flex-col items-center rounded-[var(--radius-md)] bg-accent-soft py-1.5 text-accent-strong">
      <span className="text-[11px]">{get("month")}</span>
      <span className="text-[20px] font-semibold leading-none tabular">{get("day")}</span>
      <span className="mt-0.5 text-[11px]">{get("weekday")}</span>
    </div>
  );
}

/** One appointment in the client's list. Shows scheduled time once confirmed, else what they asked for. */
export function AppointmentRow({ appointment, timeZone }: { appointment: AppointmentListItem; timeZone: string }) {
  const start = appointment.scheduledStart ?? appointment.requestedStart;
  const end = appointment.scheduledEnd ?? addMinutes(start, appointment.durationMinutes);
  const tentative = !appointment.scheduledStart;

  return (
    <Link
      href={`/appointments/${appointment.id}`}
      className="group flex items-center gap-3 px-4 py-4 transition-colors hover:bg-sunken sm:gap-4 sm:px-5"
    >
      <DateBlock date={start} timeZone={timeZone} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-[15px] font-medium">
          {appointment.mode === "CHAT" ? (
            <MessageSquare className="size-3.5 shrink-0 text-ink-3" aria-label="Chat" />
          ) : (
            <Phone className="size-3.5 shrink-0 text-ink-3" aria-label="Call" />
          )}
          <span className="truncate">{appointment.topic}</span>
        </p>
        <p className="mt-0.5 truncate text-[13px] text-ink-2">
          {appointment.consultant.name} ·{" "}
          {tentative ? `Requested ${formatTime(start, timeZone)}` : formatTimeRange(start, end, timeZone)} ·{" "}
          {appointment.durationMinutes} min
        </p>
        <span className="mt-1.5 block sm:hidden">
          <StatusBadge status={appointment.status} audience="client" />
        </span>
      </div>
      <span className="hidden sm:block">
        <StatusBadge status={appointment.status} audience="client" />
      </span>
      <ChevronRight className="size-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
