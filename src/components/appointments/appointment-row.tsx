import { ChevronRight, Clock, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import type { AppointmentListItem } from "@/modules/appointments/application/ports";
import { formatTimeRange, formatTime } from "@/lib/format";
import { addMinutes } from "@/core/time/zoned";
import { cn } from "@/lib/cn";
import { KindBadge, StatusBadge } from "./status-badge";

/** A tear-off calendar page: coloured strip with the month, big day, weekday. */
function DateBlock({ date, timeZone, tone }: { date: Date; timeZone: string; tone: "confirmed" | "pending" | "emergency" | "closed" }) {
  const parts = new Intl.DateTimeFormat("en-IN", { timeZone, day: "numeric", month: "short", weekday: "short" }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value;
  const strip = {
    confirmed: "bg-[linear-gradient(160deg,#2a5a33,#12301b)] text-gold-light",
    pending: "bg-gold text-white",
    emergency: "bg-danger text-white",
    closed: "bg-ink-3 text-white",
  }[tone];
  return (
    <div className="flex w-[54px] shrink-0 flex-col overflow-hidden rounded-[12px] border border-line bg-[#fdfcf8] text-center shadow-[0_6px_14px_-8px_rgb(15_40_20/0.35)]">
      <span className={cn("py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]", strip)}>{get("month")}</span>
      <span className="pt-1 font-display text-[22px] font-medium leading-none tabular">{get("day")}</span>
      <span className="pb-1.5 pt-0.5 text-[10.5px] font-medium text-ink-3">{get("weekday")}</span>
    </div>
  );
}

/**
 * One appointment in the client's lists. Shows the scheduled time once
 * confirmed, else what they asked for. `card` renders it as its own card
 * (the sessions page); the default is a row inside a shared card (dashboard).
 */
export function AppointmentRow({
  appointment,
  timeZone,
  variant = "row",
}: {
  appointment: AppointmentListItem;
  timeZone: string;
  variant?: "row" | "card";
}) {
  const start = appointment.scheduledStart ?? appointment.requestedStart;
  const end = appointment.scheduledEnd ?? addMinutes(start, appointment.durationMinutes);
  const tentative = !appointment.scheduledStart;
  const emergency = appointment.kind === "EMERGENCY";
  const tone =
    appointment.status === "CONFIRMED" || appointment.status === "COMPLETED"
      ? "confirmed"
      : appointment.status === "PENDING"
        ? emergency
          ? "emergency"
          : "pending"
        : "closed";
  const ModeIcon = appointment.mode === "CHAT" ? MessageSquare : Phone;

  const when = tentative
    ? emergency
      ? "Waiting for your mentor to accept"
      : appointment.preferredStarts.length > 1
        ? `${appointment.preferredStarts.length} times offered`
        : `Requested ${formatTime(start, timeZone)}`
    : formatTimeRange(start, end, timeZone);

  return (
    <Link
      href={`/appointments/${appointment.id}`}
      className={cn(
        "group flex items-center gap-3 transition-all sm:gap-4",
        variant === "card"
          ? "rounded-[18px] border border-line bg-surface p-3 shadow-[var(--shadow-card)] hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-[var(--shadow-pop)] sm:p-3.5"
          : "px-4 py-3.5 hover:bg-sunken sm:px-5",
      )}
    >
      <DateBlock date={start} timeZone={timeZone} tone={tone} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate font-display text-[16px] font-medium leading-snug sm:text-[17px]">{appointment.topic}</p>
          <KindBadge kind={appointment.kind} />
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] text-ink-2 sm:text-[13px]">
          <ModeIcon className="size-3.5 shrink-0 text-accent" aria-label={appointment.mode === "CHAT" ? "Chat" : "Call"} />
          <span className="truncate">{when}</span>
          <span aria-hidden className="text-ink-3">·</span>
          <Clock className="size-3 shrink-0 text-ink-3" />
          <span className="shrink-0">{appointment.durationMinutes}m</span>
        </p>
        <span className="mt-1.5 block sm:hidden">
          <StatusBadge status={appointment.status} audience="client" />
        </span>
      </div>
      <span className="hidden sm:block">
        <StatusBadge status={appointment.status} audience="client" />
      </span>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-ink-3 transition-colors group-hover:bg-accent-soft group-hover:text-accent-strong">
        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
