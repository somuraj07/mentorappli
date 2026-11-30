import { z } from "zod";

/**
 * UPI payments (codemode-upi-pay gateway).
 *
 *   PENDING ──gateway paid──────▶ PAID ──▶ appointment request created
 *      │  ╲──gateway underpaid─▶ UNDERPAID (refund required, never booked)
 *      │                            ▲
 *      ├──QR expired──▶ EXPIRED ────┘ (a late payment / UTR claim can still settle it)
 *      └──gateway unreachable at checkout──▶ FAILED
 *
 * Nothing in the browser can move a payment. The backend re-reads the
 * gateway with the server API key (on a signed webhook, a status poll or the
 * reconcile cron) and only that reading decides the outcome.
 */
export const PaymentStatus = {
  PENDING: "PENDING",
  PAID: "PAID",
  UNDERPAID: "UNDERPAID",
  EXPIRED: "EXPIRED",
  FAILED: "FAILED",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const RefundStatus = { NONE: "NONE", REQUIRED: "REQUIRED", REFUNDED: "REFUNDED" } as const;
export type RefundStatus = (typeof RefundStatus)[keyof typeof RefundStatus];

/** Statuses a gateway reading may still move a payment out of. */
export const SETTLEABLE: readonly PaymentStatus[] = [PaymentStatus.PENDING, PaymentStatus.EXPIRED];

/** What the client asked to book; becomes the appointment once paid. */
export const bookingSchema = z.object({
  mode: z.enum(["CHAT", "CALL"]),
  /** Absent on payments made before booking kinds existed: those were standard. */
  kind: z.enum(["STANDARD", "EMERGENCY"]).default("STANDARD"),
  /** First offered time (standard) or the order time (emergency). Kept for older readers. */
  start: z.iso.datetime({ offset: true }),
  /** Every offered time. Absent on older payments (then just `start`); empty for emergencies. */
  starts: z.array(z.iso.datetime({ offset: true })).optional(),
  durationMinutes: z.number().int().positive(),
  topic: z.string(),
  details: z.string().nullable(),
});
export type Booking = z.infer<typeof bookingSchema>;

/** The gateway's view of one payment, normalised to paise and Dates. */
export interface GatewayPayment {
  id: string;
  status: "pending" | "paid" | "underpaid" | "expired";
  orderId: string | null;
  amountMinor: number;
  payAmountMinor: number;
  paidAmountMinor: number | null;
  ref: string;
  link: string;
  qr: string | null;
  expiresAt: Date;
  paidAt: Date | null;
  utr: string | null;
  bank: string | null;
  payer: string | null;
}

export interface PaymentSnapshot {
  id: string;
  status: PaymentStatus;
  amountMinor: number;
  providerPaymentId: string | null;
}

export interface Receipt {
  paidAmountMinor: number;
  paidAt: Date;
  utr: string | null;
  bank: string | null;
  payer: string | null;
}

export type Settlement =
  | { kind: "none" }
  | ({ kind: "paid" } & Receipt)
  | ({ kind: "underpaid" } & Receipt)
  | { kind: "expired" }
  | { kind: "mismatch"; reason: string };

/** Rupees as the gateway sends them (e.g. 499.37) → paise, without float drift. */
export const rupeesToMinor = (rupees: number) => Math.round(rupees * 100);
export const minorToRupees = (minor: number) => Math.round(minor) / 100;

/**
 * Decides what a gateway reading means for our payment. Pure: the caller
 * applies the result with a conditional write so concurrent readings
 * (webhook + poll + cron) settle a payment exactly once.
 */
export function settle(payment: PaymentSnapshot, gw: GatewayPayment, now: Date): Settlement {
  // Defence in depth: the reading must be for this exact order and price.
  if (!payment.providerPaymentId || gw.id !== payment.providerPaymentId) {
    return { kind: "mismatch", reason: `gateway id ${gw.id} does not match ${payment.providerPaymentId ?? "none"}` };
  }
  if (gw.orderId !== payment.id) {
    return { kind: "mismatch", reason: `gateway order ${gw.orderId ?? "none"} does not match ${payment.id}` };
  }
  if (gw.amountMinor !== payment.amountMinor) {
    return { kind: "mismatch", reason: `gateway amount ${gw.amountMinor} does not match ${payment.amountMinor}` };
  }
  if (!SETTLEABLE.includes(payment.status)) return { kind: "none" };

  const receipt = (): Receipt => ({
    paidAmountMinor: gw.paidAmountMinor ?? 0,
    paidAt: gw.paidAt ?? now,
    utr: gw.utr,
    bank: gw.bank,
    payer: gw.payer,
  });

  switch (gw.status) {
    case "paid":
      // Never trust the label alone: the credited amount must cover the price.
      if (gw.paidAmountMinor === null || gw.paidAmountMinor < payment.amountMinor) return { kind: "underpaid", ...receipt() };
      return { kind: "paid", ...receipt() };
    case "underpaid":
      return { kind: "underpaid", ...receipt() };
    case "expired":
      return payment.status === PaymentStatus.PENDING ? { kind: "expired" } : { kind: "none" };
    case "pending":
      return { kind: "none" };
  }
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "Awaiting payment",
  PAID: "Paid",
  UNDERPAID: "Underpaid",
  EXPIRED: "Expired",
  FAILED: "Failed",
};
