import { ForbiddenError, InvalidStateError, NotFoundError, ValidationError } from "@/core/errors/app-error";
import { logger } from "@/core/logger";
import type { RequestAppointment } from "@/modules/appointments/application/request-appointment";
import type { ConsultantLookup } from "@/modules/appointments/application/ports";
import { formatMoney } from "@/lib/format";
import { settle, SETTLEABLE, type Settlement } from "../domain/payment";
import type { Clock, PaymentNotifier, PaymentRecord, PaymentRepository, UpiGateway } from "./ports";

export type SettleSource = "webhook" | "poll" | "cron" | "utr";

/**
 * The only path that moves a payment out of PENDING. It ignores whatever the
 * caller claims (webhook body, browser) and re-reads the gateway with the
 * server API key, then applies the outcome with a conditional write so
 * concurrent callers settle each payment exactly once. A PAID payment then
 * becomes an appointment request (idempotent; retried by the cron if it fails).
 */
export class SettlePayment {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: UpiGateway,
    private readonly requests: RequestAppointment,
    private readonly consultants: ConsultantLookup,
    private readonly notifier: PaymentNotifier,
    private readonly clock: Clock,
  ) {}

  async byProviderId(providerPaymentId: string, source: SettleSource) {
    const payment = await this.payments.findByProviderId(providerPaymentId);
    return payment ? this.run(payment, source) : null;
  }

  async byId(paymentId: string, source: SettleSource) {
    const payment = await this.payments.findById(paymentId);
    return payment ? this.run(payment, source) : null;
  }

  async run(payment: PaymentRecord, source: SettleSource): Promise<PaymentRecord> {
    if (SETTLEABLE.includes(payment.status) && payment.providerPaymentId) {
      const gw = await this.gateway.getPayment(payment.providerPaymentId);
      const now = this.clock.now();
      const outcome = settle(payment, gw, now);
      await this.payments.recordEvent({
        paymentId: payment.id,
        source,
        event: `gateway.${gw.status}`,
        payload: { id: gw.id, status: gw.status, orderId: gw.orderId, amountMinor: gw.amountMinor, paidAmountMinor: gw.paidAmountMinor, utr: gw.utr, outcome: outcome.kind },
      });
      await this.apply(payment, outcome);
      await this.payments.touchChecked(payment.id, now);
    }

    const fresh = (await this.payments.findById(payment.id))!;
    if (fresh.status === "PAID" && !fresh.appointmentId) await this.fulfil(fresh);
    return (await this.payments.findById(payment.id))!;
  }

  private async apply(payment: PaymentRecord, outcome: Settlement) {
    switch (outcome.kind) {
      case "none":
        return;
      case "mismatch":
        logger.error("UPI gateway reading does not match payment", { paymentId: payment.id, reason: outcome.reason });
        await this.notifier.needsAttention({
          title: "Payment check failed",
          body: `Gateway data didn't match payment ${payment.id}: ${outcome.reason}. Nothing was booked.`,
          paymentId: payment.id,
        });
        return;
      case "expired":
        await this.payments.transition(payment.id, ["PENDING"], { status: "EXPIRED" });
        return;
      case "underpaid": {
        const { kind: _k, ...receipt } = outcome;
        if (await this.payments.transition(payment.id, SETTLEABLE, { status: "UNDERPAID", receipt, refundRequired: true })) {
          const reason = `We received ${formatMoney(receipt.paidAmountMinor)} but the session costs ${formatMoney(payment.amountMinor)}. Nothing was booked; we'll refund what you paid.`;
          await this.notifier.paymentRejected({ userId: payment.userId, paymentId: payment.id, reason });
          await this.notifier.needsAttention({
            title: "Underpaid UPI payment — refund due",
            body: `${formatMoney(receipt.paidAmountMinor)} received for a ${formatMoney(payment.amountMinor)} booking (UTR ${receipt.utr ?? "unknown"}).`,
            paymentId: payment.id,
          });
        }
        return;
      }
      case "paid": {
        const { kind: _k, ...receipt } = outcome;
        await this.payments.transition(payment.id, SETTLEABLE, { status: "PAID", receipt });
        return;
      }
    }
  }

  /** Paid → appointment request. Safe to repeat; failures are kept for the cron and a human. */
  private async fulfil(payment: PaymentRecord) {
    const { booking } = payment;
    try {
      const { created } = await this.requests.fulfilPaid({
        paymentId: payment.id,
        userId: payment.userId,
        consultantId: payment.consultantId,
        mode: booking.mode,
        start: new Date(booking.start),
        durationMinutes: booking.durationMinutes,
        topic: booking.topic,
        details: booking.details,
        priceMinor: payment.amountMinor,
        orderedAt: payment.createdAt,
      });
      if (payment.fulfilmentError) await this.payments.setFulfilmentError(payment.id, null);
      if (created) {
        const fresh = await this.payments.findById(payment.id);
        const consultant = await this.consultants.findById(payment.consultantId);
        await this.notifier.paymentConfirmed({
          userId: payment.userId,
          consultantName: consultant?.name ?? "your mentor",
          appointmentId: fresh?.appointmentId ?? null,
          amountMinor: payment.amountMinor,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("paid payment could not be booked", { paymentId: payment.id, error });
      if (payment.fulfilmentError !== message) {
        await this.payments.setFulfilmentError(payment.id, message);
        await this.notifier.needsAttention({
          title: "Paid, but the booking failed",
          body: `Payment ${payment.id} (${formatMoney(payment.amountMinor)}) is confirmed but the request couldn't be created: ${message}. It will retry; refund if it can't be honoured.`,
          paymentId: payment.id,
        });
      }
    }
  }
}

/** Cron safety net: re-reads open payments (missed webhooks) and retries failed bookings. */
export class ReconcilePayments {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly settle: SettlePayment,
    private readonly clock: Clock,
  ) {}

  async execute(limit = 50) {
    const due = await this.payments.listToReconcile(this.clock.now(), limit);
    const result = { checked: 0, paid: 0, failed: 0 };
    for (const p of due) {
      try {
        const after = await this.settle.run(p, "cron");
        result.checked++;
        if (after.status === "PAID" && p.status !== "PAID") result.paid++;
      } catch (error) {
        result.failed++;
        logger.warn("payment reconcile failed", { paymentId: p.id, error });
      }
    }
    return result;
  }
}

/** Fallback when the bank alert lacks the reference: the client enters their 12-digit UTR. */
export class SubmitUtr {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: UpiGateway,
    private readonly settle: SettlePayment,
  ) {}

  async execute(input: { userId: string; paymentId: string; utr: string }) {
    if (!/^\d{12}$/.test(input.utr)) throw new ValidationError("A UTR is 12 digits.", { utr: ["Enter the 12-digit UTR"] });
    const payment = await this.payments.findById(input.paymentId);
    if (!payment) throw new NotFoundError("Payment");
    if (payment.userId !== input.userId) throw new ForbiddenError();
    if (!SETTLEABLE.includes(payment.status) || !payment.providerPaymentId) {
      throw new InvalidStateError("This payment is already settled.");
    }

    const claim = await this.gateway.submitUtr(payment.providerPaymentId, input.utr);
    await this.payments.recordEvent({ paymentId: payment.id, source: "utr", event: `utr.${claim.result}`, payload: { utr: input.utr, ...claim } });
    // The claim alone proves nothing: settle re-reads the gateway, which only
    // credits a UTR backed by a genuine bank alert.
    const after = await this.settle.run(payment, "utr");
    return { status: after.status, message: claim.message, triesLeft: claim.triesLeft };
  }
}
