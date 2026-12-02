import { CacheKeys, invalidate } from "@/core/cache/app-cache";
import type { Db } from "@/core/db/prisma";
import { isExclusionViolation } from "@/core/db/errors";
import { ConcurrencyError, ConflictError } from "@/core/errors/app-error";
import { appendToOutbox } from "@/core/events/outbox";
import type { Interval } from "@/core/time/zoned";
import type { Appointment as AppointmentRow } from "@/generated/prisma/client";
import { Appointment } from "../domain/appointment";
import { MeetingLink } from "../domain/meeting-link";
import type { AppointmentRepository, ScheduledConflict } from "../application/ports";

export class PrismaAppointmentRepository implements AppointmentRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string) {
    const row = await this.db.appointment.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async save(appointment: Appointment) {
    const events = appointment.pullEvents();
    const s = appointment.snapshot();
    const data = {
      topic: s.topic,
      details: s.details,
      durationMinutes: s.durationMinutes,
      priceMinor: s.priceMinor,
      status: s.status,
      requestedStart: s.requestedStart,
      preferredStarts: s.preferredStarts,
      scheduledStart: s.scheduledStart,
      scheduledEnd: s.scheduledEnd,
      meetingProvider: s.meeting?.provider ?? null,
      meetingUrl: s.meeting?.url ?? null,
      adminNote: s.adminNote,
      closingReason: s.closingReason,
    };

    try {
      await this.db.$transaction(async (tx) => {
        if (appointment.isNew) {
          await tx.appointment.create({
            data: { ...data, id: s.id, userId: s.userId, consultantId: s.consultantId, mode: s.mode, kind: s.kind, paymentId: s.paymentId },
          });
        } else {
          const { count } = await tx.appointment.updateMany({
            where: { id: s.id, version: s.version },
            data: { ...data, version: { increment: 1 } },
          });
          if (count === 0) throw new ConcurrencyError();
        }
        await appendToOutbox(tx, events);
      });
    } catch (error) {
      if (isExclusionViolation(error, "appointments_no_overlap")) {
        throw new ConflictError("Another confirmed session for this consultant overlaps that time.");
      }
      throw error;
    }

    await invalidate(CacheKeys.adminNav); // pending / awaiting-reply badges
    return events;
  }

  async findConfirmedOverlapping(consultantId: string, interval: Interval, excludeId?: string) {
    const rows = await this.db.appointment.findMany({
      where: {
        consultantId,
        status: "CONFIRMED",
        id: excludeId ? { not: excludeId } : undefined,
        scheduledStart: { lt: interval.end },
        scheduledEnd: { gt: interval.start },
      },
      select: { id: true, topic: true, scheduledStart: true, scheduledEnd: true, user: { select: { name: true } } },
      orderBy: { scheduledStart: "asc" },
    });

    return rows.map<ScheduledConflict>((r) => ({
      id: r.id,
      topic: r.topic,
      clientName: r.user.name,
      start: r.scheduledStart!,
      end: r.scheduledEnd!,
    }));
  }

  async existsForPayment(paymentId: string) {
    return (await this.db.appointment.count({ where: { paymentId } })) > 0;
  }

  countOpenForUser(userId: string) {
    return this.db.appointment.count({ where: { userId, status: "PENDING" } });
  }

  async existsOpenRequest(userId: string, consultantId: string, start: Date) {
    const n = await this.db.appointment.count({
      where: { userId, consultantId, requestedStart: start, status: { in: ["PENDING", "CONFIRMED"] } },
    });
    return n > 0;
  }
}

function toDomain(row: AppointmentRow): Appointment {
  return Appointment.rehydrate({
    id: row.id,
    userId: row.userId,
    consultantId: row.consultantId,
    mode: row.mode,
    kind: row.kind,
    topic: row.topic,
    details: row.details,
    durationMinutes: row.durationMinutes,
    priceMinor: row.priceMinor,
    status: row.status,
    requestedStart: row.requestedStart,
    preferredStarts: row.preferredStarts,
    scheduledStart: row.scheduledStart,
    scheduledEnd: row.scheduledEnd,
    meeting: row.meetingProvider && row.meetingUrl ? MeetingLink.rehydrate(row.meetingProvider, row.meetingUrl) : null,
    adminNote: row.adminNote,
    closingReason: row.closingReason,
    paymentId: row.paymentId,
    version: row.version,
  });
}
