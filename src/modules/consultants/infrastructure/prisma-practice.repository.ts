import type { Db } from "@/core/db/prisma";
import type { Practice, PracticeWithSchedule } from "../domain/consultant";
import type { AvailabilityWindow } from "../domain/weekly-schedule";
import type { PracticeDraft, PracticeRepository } from "../application/ports";

const fields = { id: true, chatRate: true, callRate: true, emergencyChatRate: true, emergencyCallRate: true, timezone: true, isActive: true } as const;
const withSchedule = {
  ...fields,
  availability: {
    select: { weekday: true, startMinute: true, endMinute: true },
    orderBy: [{ weekday: "asc" as const }, { startMinute: "asc" as const }],
  },
};

export class PrismaPracticeRepository implements PracticeRepository {
  constructor(private readonly db: Db) {}

  async get(): Promise<PracticeWithSchedule> {
    const row = await this.db.consultant.findFirst({ select: withSchedule, orderBy: { createdAt: "asc" } });
    if (row) return row;
    // The migration creates the row; this only covers a hand-emptied table.
    // A concurrent create loses to the singleton constraint, so re-read after.
    await this.db.consultant
      .create({ data: { id: "practice", chatRate: 0, callRate: 0, isActive: false } })
      .catch(() => undefined);
    return this.db.consultant.findFirstOrThrow({ select: withSchedule, orderBy: { createdAt: "asc" } });
  }

  findById(id: string): Promise<PracticeWithSchedule | null> {
    return this.db.consultant.findUnique({ where: { id }, select: withSchedule });
  }

  update(id: string, draft: PracticeDraft): Promise<Practice> {
    return this.db.consultant.update({ where: { id }, data: draft, select: fields });
  }

  async replaceAvailability(id: string, windows: AvailabilityWindow[]) {
    await this.db.$transaction([
      this.db.availabilityRule.deleteMany({ where: { consultantId: id } }),
      this.db.availabilityRule.createMany({ data: windows.map((w) => ({ ...w, consultantId: id })) }),
    ]);
  }
}
