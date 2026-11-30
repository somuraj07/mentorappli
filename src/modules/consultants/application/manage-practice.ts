import { ValidationError } from "@/core/errors/app-error";
import { isValidTimeZone } from "@/core/time/zoned";
import type { Practice } from "../domain/consultant";
import { WeeklySchedule, type AvailabilityWindow } from "../domain/weekly-schedule";
import type { PracticeDraft, PracticeRepository } from "./ports";

/** The admin changes prices, timezone, or opens / closes bookings. */
export class UpdatePractice {
  constructor(private readonly practice: PracticeRepository) {}

  async execute(draft: PracticeDraft): Promise<{ before: Practice; after: Practice }> {
    if (draft.timezone && !isValidTimeZone(draft.timezone)) {
      throw new ValidationError("Unknown timezone.", { timezone: ["Unknown timezone"] });
    }
    const before = await this.practice.get();
    if (draft.isActive && !before.isActive && before.availability.length === 0) {
      throw new ValidationError("Add your working hours before opening bookings. Clients can only book inside them.", {
        isActive: ["Add working hours first"],
      });
    }
    const after = await this.practice.update(before.id, draft);
    return { before, after };
  }
}

export class SetPracticeAvailability {
  constructor(private readonly practice: PracticeRepository) {}

  async execute(windows: AvailabilityWindow[]): Promise<void> {
    const practice = await this.practice.get();
    // Validates overlaps and ranges; throws ValidationError with per-day messages.
    const schedule = WeeklySchedule.create(windows, practice.timezone);
    if (schedule.windows.length === 0 && practice.isActive) {
      throw new ValidationError("Close bookings before removing all your working hours.");
    }
    await this.practice.replaceAvailability(practice.id, [...schedule.windows]);
  }
}
