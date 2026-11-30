import { InvalidStateError, NotFoundError } from "@/core/errors/app-error";
import { addMinutes, overlaps } from "@/core/time/zoned";
import { WeeklySchedule } from "@/modules/consultants/domain/weekly-schedule";
import { BookingPolicy } from "../domain/policy";
import type { AppointmentRepository, Clock, ConsultantLookup, ScheduledConflict } from "./ports";

export interface AvailabilityReport {
  withinWorkingHours: boolean;
  inPast: boolean;
  conflicts: ScheduledConflict[];
  available: boolean;
}

/**
 * Answers "can the practice take a session at this time?" for the admin
 * review screen and for the schedule use case's precondition check.
 */
export class CheckAvailability {
  constructor(
    private readonly consultants: ConsultantLookup,
    private readonly appointments: AppointmentRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    consultantId: string;
    start: Date;
    durationMinutes: number;
    excludeAppointmentId?: string;
  }): Promise<AvailabilityReport> {
    const consultant = await this.consultants.findById(input.consultantId);
    if (!consultant) throw new NotFoundError("Practice");

    const interval = { start: input.start, end: addMinutes(input.start, input.durationMinutes) };
    const schedule = WeeklySchedule.create(consultant.availability, consultant.timezone);

    const conflicts = await this.appointments.findConfirmedOverlapping(
      consultant.id,
      interval,
      input.excludeAppointmentId,
    );

    const withinWorkingHours = schedule.covers(interval);
    const inPast = input.start <= this.clock.now();

    return {
      withinWorkingHours,
      inPast,
      conflicts,
      available: withinWorkingHours && !inPast && conflicts.length === 0,
    };
  }
}

export interface BookableSlot {
  start: Date;
  available: boolean;
}

/** Client-facing slot grid for one calendar day in the practice's zone. */
export class GetBookableSlots {
  constructor(
    private readonly consultants: ConsultantLookup,
    private readonly appointments: AppointmentRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: { consultantId: string; dateKey: string; durationMinutes: number }): Promise<BookableSlot[]> {
    const consultant = await this.consultants.findById(input.consultantId);
    if (!consultant) throw new NotFoundError("Practice");
    if (!consultant.isActive) throw new InvalidStateError("Bookings are closed right now. Please check back soon.");

    const schedule = WeeklySchedule.create(consultant.availability, consultant.timezone);
    const starts = schedule.candidateStarts(input.dateKey, input.durationMinutes, BookingPolicy.slotStepMinutes);
    if (starts.length === 0) return [];

    const dayRange = { start: starts[0], end: addMinutes(starts[starts.length - 1], input.durationMinutes) };
    const booked = await this.appointments.findConfirmedOverlapping(consultant.id, dayRange);
    const earliest = addMinutes(this.clock.now(), BookingPolicy.minLeadMinutes);

    return starts.map((start) => {
      const slot = { start, end: addMinutes(start, input.durationMinutes) };
      const clash = booked.some((b) => overlaps(slot, b));
      return { start, available: start >= earliest && !clash };
    });
  }
}
