import { ValidationError } from "@/core/errors/app-error";
import {
  addMinutes,
  minuteOfDayInZone,
  wallClockToInstant,
  weekdayInZone,
  weekdayOfDateKey,
  dateKeyInZone,
  type Interval,
} from "@/core/time/zoned";

export interface AvailabilityWindow {
  weekday: number; // 0 = Sunday
  startMinute: number;
  endMinute: number;
}

/** True when `now` falls inside one of the windows, read in the consultant's own zone. */
export function isWithinHours(windows: readonly AvailabilityWindow[], timeZone: string, now = new Date()): boolean {
  const weekday = weekdayInZone(now, timeZone);
  const minute = minuteOfDayInZone(now, timeZone);
  return windows.some((w) => w.weekday === weekday && w.startMinute <= minute && minute < w.endMinute);
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/**
 * A consultant's recurring working hours, interpreted in their own timezone.
 * Immutable; construct via `WeeklySchedule.create` which enforces invariants.
 */
export class WeeklySchedule {
  private constructor(
    readonly windows: readonly AvailabilityWindow[],
    readonly timeZone: string,
  ) {}

  static create(windows: AvailabilityWindow[], timeZone: string): WeeklySchedule {
    const errors: Record<string, string[]> = {};

    for (const w of windows) {
      if (!Number.isInteger(w.weekday) || w.weekday < 0 || w.weekday > 6) {
        throw new ValidationError("Invalid weekday in schedule.");
      }
      if (w.startMinute < 0 || w.endMinute > 1440 || w.startMinute >= w.endMinute) {
        (errors[WEEKDAYS[w.weekday]] ??= []).push("End time must be after start time.");
      }
    }

    for (let day = 0; day < 7; day++) {
      const sorted = windows.filter((w) => w.weekday === day).sort((a, b) => a.startMinute - b.startMinute);
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].startMinute < sorted[i - 1].endMinute) {
          (errors[WEEKDAYS[day]] ??= []).push("Time ranges overlap.");
        }
      }
    }

    if (Object.keys(errors).length) throw new ValidationError("Fix the overlapping or invalid hours.", errors);

    const ordered = [...windows].sort((a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute);
    return new WeeklySchedule(Object.freeze(ordered), timeZone);
  }

  /** True when the interval sits entirely inside one window on a single local day. */
  covers(interval: Interval): boolean {
    const tz = this.timeZone;
    if (dateKeyInZone(interval.start, tz) !== dateKeyInZone(addMinutes(interval.end, -1), tz)) return false;

    const weekday = weekdayInZone(interval.start, tz);
    const start = minuteOfDayInZone(interval.start, tz);
    const end = start + (interval.end.getTime() - interval.start.getTime()) / 60_000;

    return this.windows.some((w) => w.weekday === weekday && w.startMinute <= start && end <= w.endMinute);
  }

  /** Candidate start instants on a calendar date (in the consultant's zone). */
  candidateStarts(dateKey: string, durationMinutes: number, stepMinutes = 30): Date[] {
    const weekday = weekdayOfDateKey(dateKey);
    const starts: Date[] = [];

    for (const w of this.windows) {
      if (w.weekday !== weekday) continue;
      for (let m = w.startMinute; m + durationMinutes <= w.endMinute; m += stepMinutes) {
        starts.push(wallClockToInstant(dateKey, m, this.timeZone));
      }
    }
    return starts.sort((a, b) => a.getTime() - b.getTime());
  }

  worksOn(weekday: number): boolean {
    return this.windows.some((w) => w.weekday === weekday);
  }
}
