import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addMinutes } from "@/core/time/zoned";
import { canPost, roomState } from "./chat-policy";

const start = new Date("2026-12-01T12:00:00Z");
const end = addMinutes(start, 30);
const confirmed = { status: "CONFIRMED" as const, scheduledStart: start, scheduledEnd: end };

describe("chat room state", () => {
  it("follows the session window", () => {
    assert.equal(roomState({ status: "PENDING", scheduledStart: null, scheduledEnd: null }, start), "awaiting");
    assert.equal(roomState(confirmed, addMinutes(start, -60)), "scheduled");
    assert.equal(roomState(confirmed, addMinutes(start, -15)), "open");
    assert.equal(roomState(confirmed, addMinutes(end, 30)), "open");
    assert.equal(roomState(confirmed, addMinutes(end, 31)), "ended");
    assert.equal(roomState({ ...confirmed, status: "COMPLETED" }, start), "closed");
    assert.equal(roomState({ ...confirmed, status: "CANCELLED" }, start), "closed");
  });

  it("lets staff post outside the window but keeps clients to it", () => {
    assert.equal(canPost("open", "client"), true);
    assert.equal(canPost("scheduled", "client"), false);
    assert.equal(canPost("scheduled", "staff"), true);
    assert.equal(canPost("ended", "staff"), true);
    assert.equal(canPost("closed", "staff"), false);
    assert.equal(canPost("awaiting", "staff"), false);
  });
});
