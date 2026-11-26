import type { TimelineEntry } from "@/modules/appointments/application/ports";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";

const LABELS: Record<string, { client: string; admin: string; tone: string }> = {
  "appointment.requested": { client: "You requested this session", admin: "Client requested", tone: "bg-warning" },
  "appointment.confirmed": { client: "Confirmed and link sent", admin: "Confirmed", tone: "bg-success" },
  "appointment.rescheduled": { client: "Time or link updated", admin: "Rescheduled", tone: "bg-info" },
  "appointment.declined": { client: "Request not accepted", admin: "Declined", tone: "bg-danger" },
  "appointment.cancelled": { client: "Cancelled", admin: "Cancelled", tone: "bg-ink-3" },
  "appointment.completed": { client: "Session completed", admin: "Completed", tone: "bg-info" },
};

function detail(entry: TimelineEntry, timeZone: string): string | null {
  const p = entry.payload;
  switch (entry.name) {
    case "appointment.confirmed":
    case "appointment.rescheduled":
      return typeof p.scheduledStart === "string" ? `For ${formatDateTime(new Date(p.scheduledStart), timeZone)}` : null;
    case "appointment.declined":
      return typeof p.reason === "string" ? p.reason : null;
    case "appointment.cancelled":
      return [p.cancelledBy === "ADMIN" ? "By our team" : "By client", typeof p.reason === "string" ? p.reason : null]
        .filter(Boolean)
        .join(" · ");
    default:
      return null;
  }
}

export function Timeline({
  entries,
  timeZone,
  audience,
}: {
  entries: TimelineEntry[];
  timeZone: string;
  audience: "client" | "admin";
}) {
  if (entries.length === 0) return null;

  return (
    <ol className="relative ml-1">
      {entries.map((e, i) => {
        const base = LABELS[e.name] ?? { client: e.name, admin: e.name, tone: "bg-ink-3" };
        const isChat = e.payload.mode === "CHAT";
        const meta =
          isChat && e.name === "appointment.confirmed"
            ? { ...base, client: "Confirmed · chat room ready" }
            : isChat && e.name === "appointment.rescheduled"
              ? { ...base, client: "Time updated" }
              : base;
        const sub = detail(e, timeZone);
        const last = i === entries.length - 1;
        return (
          <li key={e.id} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!last ? <span aria-hidden className="absolute left-[3.5px] top-3 h-full w-px bg-line" /> : null}
            <span aria-hidden className={cn("relative mt-1.5 size-2 shrink-0 rounded-full ring-4 ring-surface", meta.tone)} />
            <div className="min-w-0">
              <p className="text-[13.5px] font-medium">{meta[audience]}</p>
              {sub ? <p className="mt-0.5 text-[13px] text-ink-2">{sub}</p> : null}
              <p className="mt-0.5 text-[12px] text-ink-3 tabular">{formatDateTime(e.occurredAt, timeZone)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
