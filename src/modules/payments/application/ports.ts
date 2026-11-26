import type { Booking, GatewayPayment, PaymentStatus, Receipt, RefundStatus } from "../domain/payment";

export interface PaymentRecord {
  id: string;
  userId: string;
  consultantId: string;
  status: PaymentStatus;
  amountMinor: number;
  providerPaymentId: string | null;
  booking: Booking;
  expiresAt: Date | null;
  createdAt: Date;
  lastCheckedAt: Date | null;
  refundStatus: RefundStatus;
  appointmentId: string | null;
  fulfilmentError: string | null;
}

export interface PaymentRepository {
  findById(id: string): Promise<PaymentRecord | null>;
  findByProviderId(providerPaymentId: string): Promise<PaymentRecord | null>;
  /** An open checkout for the same booking whose QR is still usable. */
  findReusable(input: { userId: string; consultantId: string; booking: Booking; validAfter: Date }): Promise<PaymentRecord | null>;
  create(input: { userId: string; consultantId: string; amountMinor: number; booking: Booking }): Promise<PaymentRecord>;
  attachGateway(id: string, gw: GatewayPayment): Promise<void>;
  markFailed(id: string, reason: string): Promise<void>;
  /**
   * Conditional write: applies only while the payment is in one of `from`.
   * Returns false when another reader settled it first.
   */
  transition(
    id: string,
    from: readonly PaymentStatus[],
    to: { status: PaymentStatus; receipt?: Receipt; refundRequired?: boolean },
  ): Promise<boolean>;
  touchChecked(id: string, at: Date): Promise<void>;
  setFulfilmentError(id: string, error: string | null): Promise<void>;
  recordEvent(event: { paymentId: string | null; source: string; event: string; signatureValid?: boolean; payload: unknown }): Promise<void>;
  /** Payments the reconcile job should re-read now. */
  listToReconcile(now: Date, limit: number): Promise<PaymentRecord[]>;
  /** Flags the payment behind a declined/cancelled appointment. True if it changed. */
  requireRefundForAppointment(appointmentId: string): Promise<{ paymentId: string; amountMinor: number } | null>;
  resolveRefund(id: string, outcome: "REFUNDED" | "NONE", note: string): Promise<boolean>;
}

export interface UpiGateway {
  createPayment(input: { orderId: string; amountMinor: number; customer: string; note: string; metadata: Record<string, string> }): Promise<GatewayPayment>;
  /** Authoritative read with the server API key. Also nudges the gateway to read the inbox. */
  getPayment(providerPaymentId: string): Promise<GatewayPayment>;
  submitUtr(providerPaymentId: string, utr: string): Promise<{ result: string; message: string; triesLeft: number | null }>;
}

export interface PaymentNotifier {
  paymentConfirmed(input: { userId: string; consultantName: string; appointmentId: string | null; amountMinor: number }): Promise<void>;
  paymentRejected(input: { userId: string; paymentId: string; reason: string }): Promise<void>;
  /** Super admins: money arrived but something needs a human (underpaid, booking failed, refund due). */
  needsAttention(input: { title: string; body: string; paymentId: string }): Promise<void>;
}

export interface Clock {
  now(): Date;
}
