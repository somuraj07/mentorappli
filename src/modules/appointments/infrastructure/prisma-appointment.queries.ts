import type { Db } from "@/core/db/prisma";
import type { Interval } from "@/core/time/zoned";
import type { Prisma } from "@/generated/prisma/client";
import { addMinutes } from "@/core/time/zoned";
import { AppointmentStatus } from "../domain/appointment";
import type {
  AdminListFilter,
  AdminListItem,
  AdminOverview,
  AppointmentDetail,
  AppointmentListItem,
  AppointmentQueries,
  ClientScope,
} from "../application/ports";

const consultantSummary = { select: { id: true, timezone: true } } as const;

const listSelect = {
  id: true,
  mode: true,
  kind: true,
  topic: true,
  status: true,
  durationMinutes: true,
  priceMinor: true,
  requestedStart: true,
  preferredStarts: true,
  scheduledStart: true,
  scheduledEnd: true,
  meetingProvider: true,
  meetingUrl: true,
  createdAt: true,
  consultant: consultantSummary,
} satisfies Prisma.AppointmentSelect;

const adminListSelect = {
  ...listSelect,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.AppointmentSelect;

const detailSelect = {
  ...listSelect,
  details: true,
  adminNote: true,
  closingReason: true,
  version: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      timezone: true,
      dateOfBirth: true,
      gender: true,
      religion: true,
      profession: true,
      city: true,
      state: true,
      country: true,
    },
  },
  payment: {
    select: { id: true, status: true, amountMinor: true, paidAmountMinor: true, utr: true, paidAt: true, refundStatus: true },
  },
} satisfies Prisma.AppointmentSelect;

type AdminRow = Prisma.AppointmentGetPayload<{ select: typeof adminListSelect }>;
type DetailRow = Prisma.AppointmentGetPayload<{ select: typeof detailSelect }>;

const toAdminItem = ({ user, ...rest }: AdminRow): AdminListItem => ({ ...rest, client: user });
const toDetail = ({ user, ...rest }: DetailRow): AppointmentDetail => ({ ...rest, client: user });

function clientScopeWhere(userId: string, scope: ClientScope, now: Date): Prisma.AppointmentWhereInput {
  switch (scope) {
    case "pending":
      return { userId, status: "PENDING" };
    case "upcoming":
      return { userId, status: "CONFIRMED", scheduledEnd: { gte: now } };
    case "past":
      return {
        userId,
        OR: [
          { status: { in: ["COMPLETED", "DECLINED", "CANCELLED"] } },
          { status: "CONFIRMED", scheduledEnd: { lt: now } },
        ],
      };
  }
}

export class PrismaAppointmentQueries implements AppointmentQueries {
  constructor(private readonly db: Db) {}

  listForClient(userId: string, scope: ClientScope): Promise<AppointmentListItem[]> {
    const now = new Date();
    const orderBy: Prisma.AppointmentOrderByWithRelationInput[] =
      scope === "upcoming"
        ? [{ scheduledStart: "asc" }]
        : scope === "pending"
          ? [{ requestedStart: "asc" }]
          : [{ updatedAt: "desc" }];

    return this.db.appointment.findMany({
      where: clientScopeWhere(userId, scope, now),
      select: listSelect,
      orderBy,
      take: 50,
    });
  }

  async countsForClient(userId: string) {
    const now = new Date();
    const [upcoming, pending, past] = await Promise.all(
      (["upcoming", "pending", "past"] as const).map((s) =>
        this.db.appointment.count({ where: clientScopeWhere(userId, s, now) }),
      ),
    );
    return { upcoming, pending, past };
  }

  async getForClient(userId: string, id: string) {
    const row = await this.db.appointment.findFirst({ where: { id, userId }, select: detailSelect });
    return row ? toDetail(row) : null;
  }

  async getForAdmin(id: string) {
    const row = await this.db.appointment.findUnique({ where: { id }, select: detailSelect });
    return row ? toDetail(row) : null;
  }

  async listForAdmin(filter: AdminListFilter) {
    const search = filter.search?.trim();
    const where: Prisma.AppointmentWhereInput = {
      status: filter.status,
      consultantId: filter.consultantId,
      OR: search
        ? [
            { topic: { contains: search, mode: "insensitive" } },
            { user: { name: { contains: search, mode: "insensitive" } } },
            { user: { email: { contains: search, mode: "insensitive" } } },
          ]
        : undefined,
    };

    // Pending work is served oldest-first (a queue); everything else newest-first.
    const orderBy: Prisma.AppointmentOrderByWithRelationInput =
      filter.status === "PENDING"
        ? { createdAt: "asc" }
        : filter.status === "CONFIRMED"
          ? { scheduledStart: "asc" }
          : { updatedAt: "desc" };

    const [rows, total] = await Promise.all([
      this.db.appointment.findMany({
        where,
        select: adminListSelect,
        orderBy,
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.db.appointment.count({ where }),
    ]);

    return { items: rows.map(toAdminItem), total };
  }

  async countByStatus(consultantId?: string) {
    const groups = await this.db.appointment.groupBy({ by: ["status"], where: { consultantId }, _count: { _all: true } });
    const counts = Object.fromEntries(Object.values(AppointmentStatus).map((s) => [s, 0])) as Record<
      AppointmentStatus,
      number
    >;
    for (const g of groups) counts[g.status] = g._count._all;
    return counts;
  }

  async adminOverview(range: { dayStart: Date; dayEnd: Date }): Promise<AdminOverview> {
    const now = new Date();
    const in7Days = addMinutes(now, 7 * 24 * 60);
    const ago30Days = addMinutes(now, -30 * 24 * 60);

    const [pendingCount, oldestPending, today, confirmedNext7Days, completed, recent] = await Promise.all([
      this.db.appointment.count({ where: { status: "PENDING" } }),
      this.db.appointment.findFirst({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true },
      }),
      this.db.appointment.findMany({
        where: {
          status: { in: ["CONFIRMED", "COMPLETED"] },
          scheduledStart: { gte: range.dayStart, lt: range.dayEnd },
        },
        select: adminListSelect,
        orderBy: { scheduledStart: "asc" },
      }),
      this.db.appointment.count({ where: { status: "CONFIRMED", scheduledStart: { gte: now, lt: in7Days } } }),
      this.db.appointment.aggregate({
        where: { status: "COMPLETED", scheduledStart: { gte: ago30Days } },
        _count: { _all: true },
        _sum: { priceMinor: true },
      }),
      this.db.appointment.findMany({
        where: { status: "PENDING" },
        select: adminListSelect,
        orderBy: { createdAt: "asc" },
        take: 6,
      }),
    ]);

    return {
      pendingCount,
      oldestPendingAt: oldestPending?.createdAt ?? null,
      todaySessions: today.map(toAdminItem),
      confirmedNext7Days,
      completedLast30Days: completed._count._all,
      revenueLast30DaysMinor: completed._sum.priceMinor ?? 0,
      recentRequests: recent.map(toAdminItem),
    };
  }

  async consultantSessionsBetween(consultantId: string, range: Interval) {
    const rows = await this.db.appointment.findMany({
      where: {
        consultantId,
        status: "CONFIRMED",
        scheduledStart: { lt: range.end },
        scheduledEnd: { gt: range.start },
      },
      select: { id: true, topic: true, scheduledStart: true, scheduledEnd: true, user: { select: { name: true } } },
      orderBy: { scheduledStart: "asc" },
    });
    return rows.map((r) => ({
      id: r.id,
      topic: r.topic,
      clientName: r.user.name,
      start: r.scheduledStart!,
      end: r.scheduledEnd!,
    }));
  }

  async timeline(appointmentId: string) {
    const rows = await this.db.outboxEvent.findMany({
      where: { aggregateId: appointmentId },
      orderBy: { occurredAt: "asc" },
      select: { id: true, name: true, occurredAt: true, payload: true },
    });
    return rows.map((r) => ({ ...r, payload: (r.payload ?? {}) as Record<string, unknown> }));
  }
}
