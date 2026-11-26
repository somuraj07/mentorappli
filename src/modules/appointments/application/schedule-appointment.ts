import { ConcurrencyError, ConflictError, NotFoundError, ValidationError } from "@/core/errors/app-error";
import { AppointmentStatus } from "../domain/appointment";
import { MeetingLink, type MeetingProvider } from "../domain/meeting-link";
import type { CheckAvailability } from "./availability";
import type { AppointmentRepository, Clock, EventDispatcher } from "./ports";

export interface ScheduleAppointmentInput {
  appointmentId: string;
  expectedVersion: number;
  start: Date;
  durationMinutes: number;
  meetingProvider?: MeetingProvider;
  meetingUrl?: string;
  note: string | null;
  allowOutsideHours: boolean;
}

/**
 * Admin confirms a pending request, or updates time/link on a confirmed one.
 *
 * Double-booking is checked here for a readable error and enforced again by
 * the database exclusion constraint, which wins any race between two admins.
 */
export class ScheduleAppointment {
  constructor(
    private readonly appointments: AppointmentRepository,
    private readonly availability: CheckAvailability,
    private readonly dispatcher: EventDispatcher,
    private readonly clock: Clock,
  ) {}

  async execute(input: ScheduleAppointmentInput): Promise<{ status: "confirmed" | "rescheduled" }> {
    const appointment = await this.appointments.findById(input.appointmentId);
    if (!appointment) throw new NotFoundError("Appointment");
    if (appointment.version !== input.expectedVersion) throw new ConcurrencyError();

    // Chats happen in-app; only calls carry an external meeting link.
    const meeting =
      appointment.mode === "CALL"
        ? MeetingLink.create(input.meetingProvider ?? "OTHER", input.meetingUrl ?? "")
        : null;

    const report = await this.availability.execute({
      consultantId: appointment.consultantId,
      start: input.start,
      durationMinutes: input.durationMinutes,
      excludeAppointmentId: appointment.id,
    });

    if (report.conflicts.length > 0) {
      const c = report.conflicts[0];
      throw new ConflictError(`This overlaps a confirmed session with ${c.clientName} (“${c.topic}”).`);
    }
    if (!report.withinWorkingHours && !input.allowOutsideHours) {
      throw new ValidationError("That time is outside the mentor's working hours.", {
        allowOutsideHours: ["Tick “Schedule outside working hours” to confirm anyway"],
      });
    }

    const now = this.clock.now();
    const payload = { start: input.start, durationMinutes: input.durationMinutes, meeting, note: input.note, now };
    const wasPending = appointment.status === AppointmentStatus.PENDING;

    if (wasPending) appointment.confirm(payload);
    else appointment.reschedule(payload);

    const events = await this.appointments.save(appointment);
    await this.dispatcher.dispatch(events);
    return { status: wasPending ? "confirmed" : "rescheduled" };
  }
}
