import { addMinutes } from "@/core/time/zoned";
import { logger } from "@/core/logger";
import type { RequestAppointment, RequestAppointmentInput } from "@/modules/appointments/application/request-appointment";
import type { Booking } from "../domain/payment";
import { PaymentGatewayError } from "./errors";
import type { Clock, PaymentRepository, UpiGateway } from "./ports";

export type CheckoutResult = { kind: "free"; appointmentId: string } | { kind: "upi"; paymentId: string };

/**
 * Client books a session. The request is validated and priced first; then a
 * UPI payment is opened with our payment id as the gateway order id. No
 * appointment exists until SettlePayment confirms the money.
 */
export class StartCheckout {
  constructor(
    private readonly requests: RequestAppointment,
    private readonly payments: PaymentRepository,
    private readonly gateway: UpiGateway,
    private readonly clock: Clock,
  ) {}

  /**
   * `customer` is sent to the gateway and stored there. Pass an opaque id,
   * not an email or name: the gateway only needs to tell payments apart.
   */
  async execute(input: RequestAppointmentInput & { customer: string }): Promise<CheckoutResult> {
    const prepared = await this.requests.prepare(input);
    if (prepared.priceMinor === 0) {
      const { id } = await this.requests.execute(input);
      return { kind: "free", appointmentId: id };
    }

    const starts = [...input.starts].sort((a, b) => a.getTime() - b.getTime());
    const booking: Booking = {
      mode: input.mode,
      kind: input.kind,
      start: (starts[0] ?? this.clock.now()).toISOString(),
      starts: starts.map((d) => d.toISOString()),
      durationMinutes: input.durationMinutes,
      topic: input.topic,
      details: input.details,
    };

    // Double-clicks and back-button resubmits reopen the same QR instead of a second payment.
    const reusable = await this.payments.findReusable({
      userId: input.userId,
      consultantId: prepared.consultantId,
      booking,
      validAfter: addMinutes(this.clock.now(), 2),
    });
    if (reusable) return { kind: "upi", paymentId: reusable.id };

    const payment = await this.payments.create({
      userId: input.userId,
      consultantId: prepared.consultantId,
      amountMinor: prepared.priceMinor,
      booking,
    });

    try {
      const gw = await this.gateway.createPayment({
        orderId: payment.id,
        amountMinor: payment.amountMinor,
        customer: input.customer,
        note: `${input.kind === "EMERGENCY" ? "Emergency " : ""}${input.durationMinutes} min ${input.mode === "CHAT" ? "chat" : "call"} session`.slice(0, 80),
        metadata: { paymentId: payment.id, consultantId: prepared.consultantId },
      });
      if (gw.orderId !== payment.id || gw.amountMinor !== payment.amountMinor) {
        logger.error("UPI gateway echoed a different order", { paymentId: payment.id, gwOrder: gw.orderId, gwAmount: gw.amountMinor });
        throw new PaymentGatewayError();
      }
      await this.payments.attachGateway(payment.id, gw);
      await this.payments.recordEvent({ paymentId: payment.id, source: "checkout", event: "gateway.created", payload: { id: gw.id, ref: gw.ref, payAmountMinor: gw.payAmountMinor, expiresAt: gw.expiresAt } });
    } catch (error) {
      await this.payments.markFailed(payment.id, error instanceof Error ? error.message : "gateway error");
      throw error;
    }

    return { kind: "upi", paymentId: payment.id };
  }
}
