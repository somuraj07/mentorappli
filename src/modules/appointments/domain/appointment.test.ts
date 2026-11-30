import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { InvalidStateError, ValidationError } from "@/core/errors/app-error";
import { addMinutes } from "@/core/time/zoned";
import { Appointment } from "./appointment";
import { MeetingLink } from "./meeting-link";

const now = new Date("2026-12-01T06:00:00Z");
const meet = MeetingLink.create("GOOGLE_MEET", "https://meet.google.com/abc-defg-hij");

function requested(start = addMinutes(now, 24 * 60), mode: "CHAT" | "CALL" = "CALL") {
  return Appointment.request({
    userId: "u1",
    consultantId: "c1",
    mode,
    topic: "Career change",
    details: null,
    durationMinutes: 60,
    priceMinor: 400_000,
    preferredStarts: [start],
    now,
  });
}

describe("Appointment", () => {
  it("records a requested event on creation", () => {
    const a = requested();
    assert.equal(a.status, "PENDING");
    assert.deepEqual(a.pullEvents().map((e) => e.name), ["appointment.requested"]);
    assert.equal(a.pullEvents().length, 0, "events are handed over exactly once");
  });

  it("rejects requests inside the lead time or beyond the horizon", () => {
    assert.throws(() => requested(addMinutes(now, 30)), ValidationError);
    assert.throws(() => requested(addMinutes(now, 60 * 24 * 60)), ValidationError);
  });

  it("confirms a pending request at an adjusted time", () => {
    const a = requested();
    a.pullEvents();
    const start = addMinutes(now, 26 * 60);
    a.confirm({ start, durationMinutes: 45, meeting: meet, note: null, now });

    assert.equal(a.status, "CONFIRMED");
    assert.deepEqual(a.scheduledInterval, { start, end: addMinutes(start, 45) });
    assert.equal(a.pullEvents()[0]?.name, "appointment.confirmed");
  });

  it("requires a meeting link for calls but not for chats", () => {
    const call = requested();
    assert.throws(
      () => call.confirm({ start: addMinutes(now, 26 * 60), durationMinutes: 30, meeting: null, note: null, now }),
      ValidationError,
    );

    const chat = requested(addMinutes(now, 24 * 60), "CHAT");
    chat.pullEvents();
    chat.confirm({ start: addMinutes(now, 26 * 60), durationMinutes: 30, meeting: meet, note: null, now });
    assert.equal(chat.status, "CONFIRMED");
    assert.equal(chat.snapshot().meeting, null, "chat sessions never carry a meeting link");
    assert.equal(chat.pullEvents()[0]?.payload.mode, "CHAT");
  });

  it("forbids illegal transitions", () => {
    const a = requested();
    assert.throws(() => a.complete(now), InvalidStateError);
    assert.throws(() => a.reschedule({ start: addMinutes(now, 60), durationMinutes: 60, meeting: meet, note: null, now }), InvalidStateError);
    a.decline("Fully booked");
    assert.throws(() => a.decline("again"), InvalidStateError);
    assert.throws(() => a.cancel({ by: "CLIENT", reason: null, now }), InvalidStateError);
  });

  it("stops clients cancelling a confirmed session inside the cutoff, but not admins", () => {
    const start = addMinutes(now, 24 * 60);
    const late = addMinutes(start, -60);

    const a = requested();
    a.confirm({ start, durationMinutes: 60, meeting: meet, note: null, now });
    assert.throws(() => a.cancel({ by: "CLIENT", reason: null, now: late }), InvalidStateError);

    a.cancel({ by: "ADMIN", reason: "Consultant unwell", now: late });
    assert.equal(a.status, "CANCELLED");
  });

  it("keeps up to three offered times, earliest first, and rejects more", () => {
    const a = addMinutes(now, 48 * 60);
    const b = addMinutes(now, 24 * 60);
    const appt = Appointment.request({
      userId: "u1", consultantId: "c1", mode: "CHAT", topic: "t", details: null, durationMinutes: 30, priceMinor: 0,
      preferredStarts: [a, b, b], now,
    });
    assert.deepEqual(appt.snapshot().preferredStarts, [b, a], "deduplicated and sorted");
    assert.equal(appt.snapshot().requestedStart.getTime(), b.getTime());

    const four = [1, 2, 3, 4].map((d) => addMinutes(now, d * 24 * 60));
    assert.throws(
      () => Appointment.request({ userId: "u1", consultantId: "c1", mode: "CHAT", topic: "t", details: null, durationMinutes: 30, priceMinor: 0, preferredStarts: four, now }),
      ValidationError,
    );
    assert.throws(
      () => Appointment.request({ userId: "u1", consultantId: "c1", mode: "CHAT", topic: "t", details: null, durationMinutes: 30, priceMinor: 0, preferredStarts: [], now }),
      ValidationError,
    );
  });

  it("lets an emergency be requested now and started on accepting", () => {
    const e = Appointment.request({
      userId: "u1", consultantId: "c1", mode: "CHAT", kind: "EMERGENCY", topic: "t", details: null, durationMinutes: 30, priceMinor: 0,
      preferredStarts: [], now,
    });
    assert.equal(e.kind, "EMERGENCY");
    assert.equal(e.snapshot().requestedStart.getTime(), now.getTime());

    const later = addMinutes(now, 3);
    e.confirm({ start: addMinutes(later, -1), durationMinutes: 30, meeting: null, note: null, now: later });
    assert.equal(e.status, "CONFIRMED");
    assert.ok(e.scheduledInterval!.start > later, "a just-passed start becomes right now");
  });

  it("only completes once the session has started", () => {
    const start = addMinutes(now, 24 * 60);
    const a = requested();
    a.confirm({ start, durationMinutes: 60, meeting: meet, note: null, now });
    assert.throws(() => a.complete(now), InvalidStateError);
    a.complete(addMinutes(start, 5));
    assert.equal(a.status, "COMPLETED");
  });
});

describe("MeetingLink", () => {
  it("accepts matching provider hosts", () => {
    assert.ok(MeetingLink.create("ZOOM", "https://us02web.zoom.us/j/123"));
    assert.ok(MeetingLink.create("MICROSOFT_TEAMS", "https://teams.microsoft.com/l/meetup-join/x"));
    assert.ok(MeetingLink.create("OTHER", "https://whereby.com/room"));
  });

  it("rejects mismatched hosts, look-alikes and non-https", () => {
    assert.throws(() => MeetingLink.create("GOOGLE_MEET", "https://zoom.us/j/1"), ValidationError);
    assert.throws(() => MeetingLink.create("ZOOM", "https://evilzoom.us/j/1"), ValidationError);
    assert.throws(() => MeetingLink.create("OTHER", "http://example.com"), ValidationError);
    assert.throws(() => MeetingLink.create("OTHER", "not a url"), ValidationError);
  });
});
