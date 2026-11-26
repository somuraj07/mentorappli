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
