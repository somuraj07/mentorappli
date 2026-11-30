import type { Db } from "@/core/db/prisma";
import { isUniqueViolation } from "@/core/db/errors";
import type { Prisma, Payment as PaymentRow } from "@/generated/prisma/client";
import { logger } from "@/core/logger";
import type { PaymentRecord, PaymentRepository } from "../application/ports";
import { bookingSchema, type Booking, type GatewayPayment, type PaymentStatus, type Receipt } from "../domain/payment";

const withAppointment = { appointment: { select: { id: true } } } satisfies Prisma.PaymentInclude;
type Row = PaymentRow & { appointment: { id: string } | null };

function toRecord(row: Row): PaymentRecord {
  return {
    id: row.id,
    userId: row.userId,
    consultantId: row.consultantId,
    status: row.status,
    amountMinor: row.amountMinor,
    providerPaymentId: row.providerPaymentId,
    booking: bookingSchema.parse(row.booking),
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
    lastCheckedAt: row.lastCheckedAt,
    refundStatus: row.refundStatus,
    appointmentId: row.appointment?.id ?? null,
    fulfilmentError: row.fulfilmentError,
  };
}

const startsOf = (b: Booking) => (b.starts ?? [b.start]).map((s) => Date.parse(s)).sort().join(",");
const sameBooking = (a: Booking, b: Booking) =>
  a.mode === b.mode &&
  a.kind === b.kind &&
  a.durationMinutes === b.durationMinutes &&
  // Emergencies are "now": any open emergency checkout for the same mode and length is the same booking.
  (a.kind === "EMERGENCY" || startsOf(a) === startsOf(b));

export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string) {
    const row = await this.db.payment.findUnique({ where: { id }, include: withAppointment });
    return row ? toRecord(row) : null;
  }

  async findByProviderId(providerPaymentId: string) {
    const row = await this.db.payment.findUnique({ where: { providerPaymentId }, include: withAppointment });
    return row ? toRecord(row) : null;
  }

  async findReusable(input: { userId: string; consultantId: string; booking: Booking; validAfter: Date }) {
    const rows = await this.db.payment.findMany({
      where: { userId: input.userId, consultantId: input.consultantId, status: "PENDING", expiresAt: { gt: input.validAfter } },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: withAppointment,
    });
    const match = rows.map(toRecord).find((p) => sameBooking(p.booking, input.booking));
    return match ?? null;
  }

  async create(input: { userId: string; consultantId: string; amountMinor: number; booking: Booking }) {
    const row = await this.db.payment.create({ data: { ...input, booking: input.booking }, include: withAppointment });
    return toRecord(row);
  }

  async attachGateway(id: string, gw: GatewayPayment) {
    await this.db.payment.update({
      where: { id },
      data: {
        providerPaymentId: gw.id,
        payAmountMinor: gw.payAmountMinor,
        upiRef: gw.ref,
        upiLink: gw.link,
        qrSvg: gw.qr,
        expiresAt: gw.expiresAt,
      },
    });
  }

  async markFailed(id: string, reason: string) {
    await this.db.payment.updateMany({ where: { id, status: "PENDING" }, data: { status: "FAILED", failureReason: reason.slice(0, 500) } });
  }

  async transition(id: string, from: readonly PaymentStatus[], to: { status: PaymentStatus; receipt?: Receipt; refundRequired?: boolean }) {
    const r = to.receipt;
    const data: Prisma.PaymentUpdateManyMutationInput = {
      status: to.status,
      ...(r ? { paidAmountMinor: r.paidAmountMinor, paidAt: r.paidAt, utr: r.utr, bank: r.bank, payer: r.payer } : {}),
      ...(to.refundRequired ? { refundStatus: "REQUIRED" } : {}),
    };
    try {
      const { count } = await this.db.payment.updateMany({ where: { id, status: { in: [...from] } }, data });
      return count === 1;
    } catch (error) {
      // The same bank credit (UTR) can never settle two payments. Leave this
      // one unsettled for a human; the gateway is supposed to prevent this.
      if (isUniqueViolation(error, "utr")) {
        logger.error("UTR already settled another payment; not marking paid", { paymentId: id, utr: r?.utr });
        return false;
      }
      throw error;
    }
  }

  async touchChecked(id: string, at: Date) {
    await this.db.payment.update({ where: { id }, data: { lastCheckedAt: at } });
  }

  async setFulfilmentError(id: string, error: string | null) {
    await this.db.payment.update({ where: { id }, data: { fulfilmentError: error?.slice(0, 500) ?? null } });
  }

  async recordEvent(event: { paymentId: string | null; source: string; event: string; signatureValid?: boolean; payload: unknown }) {
    await this.db.paymentEvent.create({
      data: {
        paymentId: event.paymentId,
        source: event.source,
        event: event.event.slice(0, 80),
        signatureValid: event.signatureValid,
        payload: (event.payload ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async listToReconcile(now: Date, limit: number) {
    const minute = new Date(now.getTime() - 60_000);
    const rows = await this.db.payment.findMany({
      where: {
        OR: [
          // Open checkouts: the gateway matches alerts up to 30 min after expiry, UTR claims up to 48 h.
          { status: "PENDING", providerPaymentId: { not: null }, createdAt: { gt: new Date(now.getTime() - 49 * 3_600_000) } },
          { status: "EXPIRED", expiresAt: { gt: new Date(now.getTime() - 48 * 3_600_000) } },
          // Paid, but the request was never created: retry fulfilment.
          { status: "PAID", appointment: { is: null } },
        ],
        AND: [{ OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: minute } }, { status: "PAID" }] }],
      },
      orderBy: { createdAt: "asc" },
      take: limit,
      include: withAppointment,
    });
    return rows.map(toRecord);
  }

  async requireRefundForAppointment(appointmentId: string) {
    const row = await this.db.payment.findFirst({
      where: { appointment: { is: { id: appointmentId } }, status: "PAID", refundStatus: "NONE" },
      select: { id: true, amountMinor: true, paidAmountMinor: true },
    });
    if (!row) return null;
    const { count } = await this.db.payment.updateMany({ where: { id: row.id, refundStatus: "NONE" }, data: { refundStatus: "REQUIRED" } });
    return count === 1 ? { paymentId: row.id, amountMinor: row.paidAmountMinor ?? row.amountMinor } : null;
  }

  async resolveRefund(id: string, outcome: "REFUNDED" | "NONE", note: string) {
    const { count } = await this.db.payment.updateMany({
      where: { id, refundStatus: "REQUIRED" },
      data: { refundStatus: outcome, refundNote: note.slice(0, 500) },
    });
    return count === 1;
  }
}

export interface PaymentListItem {
  id: string;
  status: PaymentStatus;
  amountMinor: number;
  paidAmountMinor: number | null;
  utr: string | null;
  upiRef: string | null;
  refundStatus: "NONE" | "REQUIRED" | "REFUNDED";
  refundNote: string | null;
  fulfilmentError: string | null;
  createdAt: Date;
  paidAt: Date | null;
  client: { id: string; name: string; email: string };
  appointmentId: string | null;
}

/** Read model for the admin payments page and the client checkout page. */
export class PrismaPaymentQueries {
  constructor(private readonly db: Db) {}

  async list(filter: { status?: PaymentStatus; refund?: "REQUIRED"; page: number; pageSize: number }) {
    const where: Prisma.PaymentWhereInput = { status: filter.status, refundStatus: filter.refund };
    const [rows, total, attention] = await Promise.all([
      this.db.payment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
        include: {
          user: { select: { id: true, name: true, email: true } },
          appointment: { select: { id: true } },
        },
      }),
      this.db.payment.count({ where }),
      this.db.payment.count({ where: { refundStatus: "REQUIRED" } }),
    ]);
    const items: PaymentListItem[] = rows.map((r) => ({
      id: r.id,
      status: r.status,
      amountMinor: r.amountMinor,
      paidAmountMinor: r.paidAmountMinor,
      utr: r.utr,
      upiRef: r.upiRef,
      refundStatus: r.refundStatus,
      refundNote: r.refundNote,
      fulfilmentError: r.fulfilmentError,
      createdAt: r.createdAt,
      paidAt: r.paidAt,
      client: r.user,
      appointmentId: r.appointment?.id ?? null,
    }));
    return { items, total, refundsDue: attention };
  }

  async totals(since: Date) {
    const agg = await this.db.payment.aggregate({ where: { status: "PAID", paidAt: { gte: since } }, _sum: { paidAmountMinor: true }, _count: { _all: true } });
    return { collectedMinor: agg._sum.paidAmountMinor ?? 0, count: agg._count._all };
  }

  /** Everything the checkout page shows, for the paying client only. */
  checkoutFor(userId: string, id: string) {
    return this.db.payment.findFirst({
      where: { id, userId },
      select: {
        id: true,
        status: true,
        amountMinor: true,
        payAmountMinor: true,
        upiRef: true,
        upiLink: true,
        qrSvg: true,
        expiresAt: true,
        booking: true,
        createdAt: true,
        failureReason: true,
        refundStatus: true,
        appointment: { select: { id: true } },
      },
    });
  }
}
