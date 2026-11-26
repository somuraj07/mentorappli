import type { Db } from "@/core/db/prisma";
import type { Consultant, ConsultantWithSchedule } from "../domain/consultant";
import type { AvailabilityWindow } from "../domain/weekly-schedule";
import type {
  ConsultantDraft,
  ConsultantListItem,
  ConsultantQueries,
  ConsultantRepository,
} from "../application/ports";

const windowFields = { weekday: true, startMinute: true, endMinute: true } as const;

export class PrismaConsultantRepository implements ConsultantRepository {
  constructor(private readonly db: Db) {}

  findById(id: string) {
    return this.db.consultant.findUnique({
      where: { id },
      include: { availability: { select: windowFields, orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] } },
    });
  }

  findBySlug(slug: string) {
    return this.db.consultant.findUnique({
      where: { slug },
      include: { availability: { select: windowFields, orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] } },
    });
  }

  async slugExists(slug: string, exceptId?: string) {
    return (await this.db.consultant.count({ where: { slug, NOT: exceptId ? { id: exceptId } : undefined } })) > 0;
  }

  create(draft: ConsultantDraft & { slug: string }): Promise<Consultant> {
    return this.db.consultant.create({ data: draft });
  }

  update(id: string, draft: Partial<ConsultantDraft>): Promise<Consultant> {
    return this.db.consultant.update({ where: { id }, data: draft });
  }

  async findIdByUserId(userId: string) {
    const row = await this.db.consultant.findUnique({ where: { userId }, select: { id: true } });
    return row?.id ?? null;
  }

  async hideByUserId(userId: string) {
    await this.db.consultant.updateMany({ where: { userId }, data: { isActive: false } });
  }

  async replaceAvailability(id: string, windows: AvailabilityWindow[]) {
    await this.db.$transaction([
      this.db.availabilityRule.deleteMany({ where: { consultantId: id } }),
      this.db.availabilityRule.createMany({ data: windows.map((w) => ({ ...w, consultantId: id })) }),
    ]);
  }
}

export class PrismaConsultantQueries implements ConsultantQueries {
  constructor(private readonly db: Db) {}

  listActive(): Promise<ConsultantWithSchedule[]> {
    return this.db.consultant.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: { availability: { select: windowFields, orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] } },
    });
  }

  async listAll(): Promise<ConsultantListItem[]> {
    const rows = await this.db.consultant.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      include: {
        user: { select: { email: true, isActive: true } },
        availability: { select: { weekday: true } },
        _count: {
          select: { appointments: { where: { status: "CONFIRMED", scheduledStart: { gte: new Date() } } } },
        },
      },
    });

    return rows.map(({ availability, _count, user, ...c }) => ({
      ...c,
      login: user,
      workingDays: [...new Set(availability.map((a) => a.weekday))].sort(),
      upcomingSessions: _count.appointments,
    }));
  }
}
