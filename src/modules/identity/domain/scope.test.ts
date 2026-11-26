import { test } from "node:test";
import assert from "node:assert/strict";
import { canOperateConsultant, consultantScope } from "./scope";

test("staff operate every mentor", () => {
  assert.equal(canOperateConsultant({ id: "a", role: "ADMIN", consultantId: null }, "c1"), true);
  assert.equal(canOperateConsultant({ id: "s", role: "SUPER_ADMIN", consultantId: null }, "c1"), true);
  assert.equal(consultantScope({ id: "s", role: "SUPER_ADMIN", consultantId: null }), undefined);
});

test("a mentor operates only their own profile", () => {
  const mentor = { id: "m", role: "MENTOR" as const, consultantId: "c1" };
  assert.equal(canOperateConsultant(mentor, "c1"), true);
  assert.equal(canOperateConsultant(mentor, "c2"), false);
  assert.equal(consultantScope(mentor), "c1");
});

test("an unlinked mentor and clients operate nothing", () => {
  assert.equal(canOperateConsultant({ id: "m", role: "MENTOR", consultantId: null }, "c1"), false);
  assert.equal(canOperateConsultant({ id: "u", role: "USER", consultantId: null }, "c1"), false);
  assert.notEqual(consultantScope({ id: "m", role: "MENTOR", consultantId: null }), undefined);
});
