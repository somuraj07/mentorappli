import type { AppointmentStatus } from "@/modules/appointments/domain/appointment";
import { Badge, Dot, type Tone } from "@/components/ui/primitives";

export const STATUS_META: Record<AppointmentStatus, { label: string; clientLabel: string; tone: Tone }> = {
  PENDING: { label: "Pending", clientLabel: "Awaiting confirmation", tone: "warning" },
  CONFIRMED: { label: "Confirmed", clientLabel: "Confirmed", tone: "success" },
  DECLINED: { label: "Declined", clientLabel: "Not accepted", tone: "danger" },
  CANCELLED: { label: "Cancelled", clientLabel: "Cancelled", tone: "neutral" },
  COMPLETED: { label: "Completed", clientLabel: "Completed", tone: "info" },
};

export function StatusBadge({ status, audience = "admin" }: { status: AppointmentStatus; audience?: "admin" | "client" }) {
  const meta = STATUS_META[status];
  return (
    <Badge tone={meta.tone}>
      <Dot tone={meta.tone} />
      {audience === "client" ? meta.clientLabel : meta.label}
    </Badge>
  );
}

/** Red "Emergency" tag; renders nothing for standard sessions. */
export function KindBadge({ kind, className }: { kind: "STANDARD" | "EMERGENCY"; className?: string }) {
  if (kind !== "EMERGENCY") return null;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-danger px-2 py-0.5 text-[11px] font-semibold leading-4 text-white ${className ?? ""}`}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-white" /> Emergency
    </span>
  );
}
