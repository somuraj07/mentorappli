import type { EventBus } from "@/core/events/event-bus";
import { formatMoney } from "@/lib/format";
import type { AppointmentCancelled, AppointmentDeclined } from "@/modules/appointments/domain/appointment.events";
import type { PaymentNotifier, PaymentRepository } from "./ports";

/**
 * A paid request that is declined or cancelled owes the client their money.
 * The gateway has no refund API, so we flag it for the super admin, who
 * sends the UPI refund and marks it done (or records why none is due).
 */
export function registerRefundSubscribers(bus: EventBus, deps: { payments: PaymentRepository; notifier: PaymentNotifier }) {
  const flag = async (appointmentId: string, why: string) => {
    const due = await deps.payments.requireRefundForAppointment(appointmentId);
    if (!due) return;
    await deps.notifier.needsAttention({
      title: "Refund due",
      body: `${formatMoney(due.amountMinor)} — ${why}.`,
      paymentId: due.paymentId,
    });
  };

  bus.subscribe<AppointmentDeclined>("appointment.declined", async function flagRefundOnDecline(e) {
    await flag(e.aggregateId, "paid request was declined");
  });

  bus.subscribe<AppointmentCancelled>("appointment.cancelled", async function flagRefundOnCancel(e) {
    await flag(e.aggregateId, e.payload.cancelledBy === "CLIENT" ? "client cancelled a paid session" : "paid session was cancelled by the team");
  });
}
