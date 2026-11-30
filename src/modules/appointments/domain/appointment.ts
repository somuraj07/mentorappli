import { AggregateRoot, createEvent } from "@/core/events/domain-event";
import type { BookingKind, SessionMode } from "@/modules/consultants/domain/consultant";
import { InvalidStateError, ValidationError } from "@/core/errors/app-error";
import { addMinutes, type Interval } from "@/core/time/zoned";
import type { AppointmentEvent } from "./appointment.events";
import type { MeetingLink } from "./meeting-link";
import { BookingPolicy, isSessionDuration } from "./policy";

export const AppointmentStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  DECLINED: "DECLINED",
  CANCELLED: "CANCELLED",
  COMPLETED: "COMPLETED",
} as const;

export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export interface AppointmentProps {
  id: string;
  userId: string;
  consultantId: string;
  mode: SessionMode;
  kind: BookingKind;
  topic: string;
  details: string | null;
  durationMinutes: number;
  priceMinor: number;
  status: AppointmentStatus;
  requestedStart: Date;
  /** Times the client offered (standard only), earliest first. */
  preferredStarts: Date[];
  scheduledStart: Date | null;
  scheduledEnd: Date | null;
  meeting: MeetingLink | null;
  adminNote: string | null;
  closingReason: string | null;
  /** The confirmed payment this request was created from; null for free sessions. */
  paymentId: string | null;
  version: number;
}

/**
 * Lifecycle
 *
 *   PENDING ──confirm──▶ CONFIRMED ──complete──▶ COMPLETED
 *      │                   │  ▲
 *      │                   └──┘ reschedule
 *      ├──decline──▶ DECLINED
 *      └──cancel───▶ CANCELLED ◀──cancel── CONFIRMED
 *
 * Every transition validates its preconditions and records a domain event.
 * Nothing outside this class mutates appointment state.
 */
export class Appointment extends AggregateRoot<AppointmentEvent> {
  #isNew: boolean;

  private constructor(
    private props: AppointmentProps,
    isNew: boolean,
  ) {
    super();
    this.#isNew = isNew;
  }

  // ── Factories ────────────────────────────────────────────────────────────

  /**
   * STANDARD: the client offers 1–3 distinct times, each inside the lead time
   * and horizon; the earliest becomes requestedStart. EMERGENCY: no times, the
   * request is "now" (requestedStart = now) and the admin starts it on accepting.
   */
  static request(input: {
    userId: string;
    consultantId: string;
    mode: SessionMode;
    kind?: BookingKind;
    topic: string;
    details: string | null;
    durationMinutes: number;
    priceMinor: number;
    /** Standard: the offered times. Ignored for emergencies. */
    preferredStarts: Date[];
    now: Date;
    paymentId?: string | null;
  }): Appointment {
    if (!isSessionDuration(input.durationMinutes)) {
      throw new ValidationError("Choose a supported session length.", { durationMinutes: ["Unsupported length"] });
    }

    const kind: BookingKind = input.kind ?? "STANDARD";
    const preferredStarts = kind === "EMERGENCY" ? [] : Appointment.validatedPreferredStarts(input.preferredStarts, input.now);
    const requestedStart = kind === "EMERGENCY" ? input.now : preferredStarts[0];

    const appointment = new Appointment(
      {
        id: crypto.randomUUID(),
        userId: input.userId,
        consultantId: input.consultantId,
        mode: input.mode,
        kind,
        topic: input.topic,
        details: input.details,
        durationMinutes: input.durationMinutes,
        priceMinor: input.priceMinor,
        status: AppointmentStatus.PENDING,
        requestedStart,
        preferredStarts,
        scheduledStart: null,
        scheduledEnd: null,
        meeting: null,
        adminNote: null,
        closingReason: null,
        paymentId: input.paymentId ?? null,
        version: 0,
      },
      true,
    );

    appointment.record(
      createEvent("appointment.requested", appointment.id, {
        userId: input.userId,
        consultantId: input.consultantId,
        mode: input.mode,
        kind,
        topic: input.topic,
        requestedStart: requestedStart.toISOString(),
        preferredStarts: preferredStarts.map((d) => d.toISOString()),
        durationMinutes: input.durationMinutes,
      }),
    );
    return appointment;
  }

  /** 1–3 distinct times, each inside the lead time and horizon, earliest first. */
  private static validatedPreferredStarts(starts: Date[], now: Date): Date[] {
    const unique = [...new Map(starts.map((d) => [d.getTime(), d])).values()].sort((a, b) => a.getTime() - b.getTime());
    if (unique.length === 0) {
      throw new ValidationError("Pick at least one date and time.", { starts: ["Pick at least one time"] });
    }
    if (unique.length > BookingPolicy.maxPreferredSlots) {
      throw new ValidationError(`Pick up to ${BookingPolicy.maxPreferredSlots} times.`, {
        starts: [`Up to ${BookingPolicy.maxPreferredSlots} times`],
      });
    }
    const earliest = addMinutes(now, BookingPolicy.minLeadMinutes);
    const latest = addMinutes(now, BookingPolicy.horizonDays * 24 * 60);
    if (unique.some((d) => d < earliest)) {
      throw new ValidationError(`Sessions must be booked at least ${BookingPolicy.minLeadMinutes / 60} hours ahead.`, {
        starts: ["Too soon — pick a later time"],
      });
    }
    if (unique.some((d) => d > latest)) {
      throw new ValidationError(`Sessions can be booked up to ${BookingPolicy.horizonDays} days ahead.`, {
        starts: ["Too far ahead"],
      });
    }
    return unique;
  }

  static rehydrate(props: AppointmentProps): Appointment {
    return new Appointment(props, false);
  }

  // ── Transitions ──────────────────────────────────────────────────────────

  /**
   * Admin commits to a time. CALL sessions also need a meeting link; CHAT
   * sessions happen in the built-in chat room. Start may differ from the request.
   */
  confirm(input: { start: Date; durationMinutes: number; meeting: MeetingLink | null; note: string | null; now: Date }) {
    this.assertStatus([AppointmentStatus.PENDING], "Only pending requests can be confirmed.");
    // Emergencies start on accepting: a "now" picked in a minute-precise form may already be a few seconds old.
    const graceStart = addMinutes(input.now, -BookingPolicy.emergencyStartGraceMinutes);
    const start =
      this.props.kind === "EMERGENCY" && input.start <= input.now && input.start >= graceStart ? addMinutes(input.now, 0.5) : input.start;
    const slot = this.validatedSlot(start, input.durationMinutes, input.now);
    const meeting = this.validatedMeeting(input.meeting);

    Object.assign(this.props, {
      status: AppointmentStatus.CONFIRMED,
      scheduledStart: slot.start,
      scheduledEnd: slot.end,
      durationMinutes: input.durationMinutes,
      meeting,
      adminNote: input.note,
    });

    this.record(
      createEvent("appointment.confirmed", this.id, {
        ...this.parties(),
        scheduledStart: slot.start.toISOString(),
        scheduledEnd: slot.end.toISOString(),
        meetingProvider: meeting?.provider ?? null,
        meetingUrl: meeting?.url ?? null,
      }),
    );
  }

  /** Move a confirmed session or swap its link. */
  reschedule(input: { start: Date; durationMinutes: number; meeting: MeetingLink | null; note: string | null; now: Date }) {
    this.assertStatus([AppointmentStatus.CONFIRMED], "Only confirmed sessions can be rescheduled.");
    const previousStart = this.props.scheduledStart!;
    const slot = this.validatedSlot(input.start, input.durationMinutes, input.now);
    const meeting = this.validatedMeeting(input.meeting);

    Object.assign(this.props, {
      scheduledStart: slot.start,
      scheduledEnd: slot.end,
      durationMinutes: input.durationMinutes,
      meeting,
      adminNote: input.note,
    });

    this.record(
      createEvent("appointment.rescheduled", this.id, {
        ...this.parties(),
        previousStart: previousStart.toISOString(),
        scheduledStart: slot.start.toISOString(),
        scheduledEnd: slot.end.toISOString(),
        meetingUrl: meeting?.url ?? null,
      }),
    );
  }

  decline(reason: string) {
    this.assertStatus([AppointmentStatus.PENDING], "Only pending requests can be declined.");
    this.props.status = AppointmentStatus.DECLINED;
    this.props.closingReason = reason;
    this.record(createEvent("appointment.declined", this.id, { ...this.parties(), reason }));
  }

  cancel(input: { by: "CLIENT" | "ADMIN"; reason: string | null; now: Date }) {
    this.assertStatus(
      [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
      "This appointment can no longer be cancelled.",
    );

    const wasConfirmed = this.props.status === AppointmentStatus.CONFIRMED;
    if (input.by === "CLIENT" && wasConfirmed) {
      const cutoff = addMinutes(this.props.scheduledStart!, -BookingPolicy.clientCancelCutoffMinutes);
      if (input.now > cutoff) {
        throw new InvalidStateError(
          `Confirmed sessions can be cancelled up to ${BookingPolicy.clientCancelCutoffMinutes / 60} hours before they start. Please contact support.`,
        );
      }
    }

    this.props.status = AppointmentStatus.CANCELLED;
    this.props.closingReason = input.reason;
    this.record(
      createEvent("appointment.cancelled", this.id, {
        ...this.parties(),
        cancelledBy: input.by,
        reason: input.reason,
        wasConfirmed,
      }),
    );
  }

  complete(now: Date) {
    this.assertStatus([AppointmentStatus.CONFIRMED], "Only confirmed sessions can be completed.");
    if (now < this.props.scheduledStart!) {
      throw new InvalidStateError("A session can't be marked complete before it starts.");
    }
    this.props.status = AppointmentStatus.COMPLETED;
    this.record(createEvent("appointment.completed", this.id, this.parties()));
  }

  // ── Read side ────────────────────────────────────────────────────────────

  get id() {
    return this.props.id;
  }
  get userId() {
    return this.props.userId;
  }
  get consultantId() {
    return this.props.consultantId;
  }
  get status() {
    return this.props.status;
  }
  get mode() {
    return this.props.mode;
  }
  get kind() {
    return this.props.kind;
  }
  get version() {
    return this.props.version;
  }
  get paymentId() {
    return this.props.paymentId;
  }
  get isNew() {
    return this.#isNew;
  }
  get scheduledInterval(): Interval | null {
    const { scheduledStart, scheduledEnd } = this.props;
    return scheduledStart && scheduledEnd ? { start: scheduledStart, end: scheduledEnd } : null;
  }

  snapshot(): Readonly<AppointmentProps> {
    return { ...this.props };
  }

  // ── Internals ────────────────────────────────────────────────────────────

  private parties() {
    return { userId: this.props.userId, consultantId: this.props.consultantId, mode: this.props.mode };
  }

  private assertStatus(allowed: AppointmentStatus[], message: string) {
    if (!allowed.includes(this.props.status)) throw new InvalidStateError(message);
  }

  private validatedMeeting(meeting: MeetingLink | null): MeetingLink | null {
    if (this.props.mode === "CHAT") return null;
    if (!meeting) {
      throw new ValidationError("Call sessions need a meeting link.", { meetingUrl: ["Paste the meeting link"] });
    }
    return meeting;
  }

  private validatedSlot(start: Date, durationMinutes: number, now: Date): Interval {
    if (!isSessionDuration(durationMinutes)) {
      throw new ValidationError("Choose a supported session length.", { durationMinutes: ["Unsupported length"] });
    }
    if (start <= now) {
      throw new ValidationError("The session must start in the future.", { start: ["Pick a future time"] });
    }
    return { start, end: addMinutes(start, durationMinutes) };
  }
}
