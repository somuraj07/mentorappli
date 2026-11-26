import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ValidationError } from "@/core/errors/app-error";
import { addMinutes } from "@/core/time/zoned";
import { WeeklySchedule } from "./weekly-schedule";

const IST = "Asia/Kolkata";
// Mondays 10:00–13:00 IST
const schedule = WeeklySchedule.create([{ weekday: 1, startMinute: 600, endMinute: 780 }], IST);

describe("WeeklySchedule", () => {
  it("covers intervals fully inside a window, in the consultant's zone", () => {
    const start = new Date("2026-12-07T04:30:00Z"); // Mon 10:00 IST
    assert.equal(schedule.covers({ start, end: addMinutes(start, 60) }), true);
    assert.equal(schedule.covers({ start, end: addMinutes(start, 180) }), true, "ends exactly at window close");
  });

  it("rejects intervals that spill out of the window or fall on another day", () => {
    const start = new Date("2026-12-07T06:30:00Z"); // Mon 12:00 IST
    assert.equal(schedule.covers({ start, end: addMinutes(start, 90) }), false);
    const tuesday = new Date("2026-12-08T04:30:00Z");
    assert.equal(schedule.covers({ start: tuesday, end: addMinutes(tuesday, 30) }), false);
  });

  it("generates slot starts on the half hour", () => {
    const starts = schedule.candidateStarts("2026-12-07", 60, 30);
    assert.deepEqual(
      starts.map((d) => d.toISOString()),
      ["2026-12-07T04:30:00.000Z", "2026-12-07T05:00:00.000Z", "2026-12-07T05:30:00.000Z", "2026-12-07T06:00:00.000Z", "2026-12-07T06:30:00.000Z"],
    );
    assert.equal(schedule.candidateStarts("2026-12-08", 60).length, 0);
  });

  it("refuses overlapping or inverted windows", () => {
    assert.throws(
      () =>
        WeeklySchedule.create(
          [
            { weekday: 2, startMinute: 600, endMinute: 720 },
            { weekday: 2, startMinute: 700, endMinute: 800 },
          ],
          IST,
        ),
      ValidationError,
    );
    assert.throws(() => WeeklySchedule.create([{ weekday: 2, startMinute: 700, endMinute: 600 }], IST), ValidationError);
  });

  it("handles DST zones", () => {
    // London switches to BST on 2027-03-28; 09:00 local is 09:00Z before and 08:00Z after.
    const london = WeeklySchedule.create([{ weekday: 1, startMinute: 540, endMinute: 600 }], "Europe/London");
    assert.equal(london.candidateStarts("2027-03-22", 60)[0]?.toISOString(), "2027-03-22T09:00:00.000Z");
    assert.equal(london.candidateStarts("2027-03-29", 60)[0]?.toISOString(), "2027-03-29T08:00:00.000Z");
  });
});
