import { TZDate } from "@date-fns/tz";

/**
 * Timezone arithmetic. Everything persisted is a UTC instant; these helpers
 * translate between instants and wall-clock values in a given IANA zone.
 * Kept free of server-only imports so client components can use them too.
 */

export interface Interval {
  start: Date;
  end: Date;
}

/** `2026-03-14` + 600 (10:00) in Asia/Kolkata → the corresponding UTC instant. */
export function wallClockToInstant(dateKey: string, minuteOfDay: number, timeZone: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const zoned = new TZDate(y, m - 1, d, Math.floor(minuteOfDay / 60), minuteOfDay % 60, 0, timeZone);
  return new Date(zoned.getTime());
}

export function dateKeyInZone(instant: Date, timeZone: string): string {
  const z = new TZDate(instant.getTime(), timeZone);
  return `${z.getFullYear()}-${String(z.getMonth() + 1).padStart(2, "0")}-${String(z.getDate()).padStart(2, "0")}`;
}

export function weekdayInZone(instant: Date, timeZone: string): number {
  return new TZDate(instant.getTime(), timeZone).getDay();
}

export function minuteOfDayInZone(instant: Date, timeZone: string): number {
  const z = new TZDate(instant.getTime(), timeZone);
  return z.getHours() * 60 + z.getMinutes();
}

/** Weekday of a calendar date, independent of any zone. */
export function weekdayOfDateKey(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addMinutes(instant: Date, minutes: number): Date {
  return new Date(instant.getTime() + minutes * 60_000);
}

/** Half-open overlap: [a.start, a.end) ∩ [b.start, b.end) ≠ ∅ */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}
