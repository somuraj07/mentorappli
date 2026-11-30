import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ValidationError } from "@/core/errors/app-error";
import type { PracticeWithSchedule } from "../domain/consultant";
import { SetPracticeAvailability, UpdatePractice } from "./manage-practice";
import type { PracticeRepository } from "./ports";

function fakePractice(initial: Partial<PracticeWithSchedule> = {}) {
  let row: PracticeWithSchedule = {
    id: "practice",
    chatRate: 0,
    callRate: 0,
    emergencyChatRate: 0,
    emergencyCallRate: 0,
    timezone: "Asia/Kolkata",
    isActive: false,
    availability: [],
    ...initial,
  };
  const repo: PracticeRepository = {
    get: async () => row,
    findById: async (id) => (id === row.id ? row : null),
    update: async (_id, draft) => (row = { ...row, ...draft }),
    replaceAvailability: async (_id, windows) => void (row = { ...row, availability: windows }),
  };
  return { repo, current: () => row };
}

const monday9to5 = [{ weekday: 1, startMinute: 9 * 60, endMinute: 17 * 60 }];

describe("practice settings", () => {
  it("won't open bookings before there are working hours", async () => {
    const { repo } = fakePractice();
    await assert.rejects(new UpdatePractice(repo).execute({ isActive: true }), ValidationError);
  });

  it("opens bookings and changes prices once hours exist", async () => {
    const { repo, current } = fakePractice({ availability: monday9to5 });
    const { before, after } = await new UpdatePractice(repo).execute({ isActive: true, chatRate: 2000, callRate: 3000 });
    assert.equal(before.isActive, false);
    assert.deepEqual([after.isActive, current().chatRate, current().callRate], [true, 2000, 3000]);
  });

  it("rejects an unknown timezone", async () => {
    const { repo } = fakePractice();
    await assert.rejects(new UpdatePractice(repo).execute({ timezone: "Mars/Olympus" }), ValidationError);
  });

  it("won't remove every working hour while bookings are open", async () => {
    const { repo } = fakePractice({ isActive: true, availability: monday9to5 });
    await assert.rejects(new SetPracticeAvailability(repo).execute([]), ValidationError);
  });
});
