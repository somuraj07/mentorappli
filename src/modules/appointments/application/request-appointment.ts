import { isUniqueViolation } from "@/core/db/errors";
import { ConflictError, NotFoundError, ValidationError } from "@/core/errors/app-error";
import { addMinutes } from "@/core/time/zoned";
import { priceFor, rateFor, type SessionMode } from "@/modules/consultants/domain/consultant";
import { WeeklySchedule } from "@/modules/consultants/domain/weekly-schedule";
import { Appointment } from "../domain/appointment";
import { BookingPolicy } from "../domain/policy";
import type { AppointmentRepository, Clock, ConsultantLookup, EventDispatcher } from "./ports";

export interface RequestAppointmentInput {
  userId: string;
  consultantId: string;
  mode: SessionMode;
  start: Date;
  durationMinutes: number;
  topic: string;
  details: string | null;
}

export interface PreparedRequest {
  consultantId: string;
  consultantName: string;
  priceMinor: number;
}

/**
 * A client asks for a session. This does not reserve the slot — only a
 * confirmation does — but we reject requests that could never be honoured
 * so the queue stays clean.
 *
 * Paid sessions run in two steps: `prepare` validates and prices the request
 * before any money moves; `fulfilPaid` creates it once the backend has
 * confirmed the payment, and is safe to call any number of times.
 */
export class RequestAppointment {
  constructor(
    private readonly appointments: AppointmentRepository,
    private readonly consultants: ConsultantLookup,
    private readonly dispatcher: EventDispatcher,
    private readonly clock: Clock,
  ) {}

  /** Every check a new request must pass, without saving anything. */
  async prepare(input: RequestAppointmentInput): Promise<PreparedRequest> {
    const consultant = await this.consultants.findById(input.consultantId);
    if (!consultant || !consultant.isActive) throw new NotFoundError("Mentor");

    const interval = { start: input.start, end: addMinutes(input.start, input.durationMinutes) };
    const schedule = WeeklySchedule.create(consultant.availability, consultant.timezone);
    if (!schedule.covers(interval)) {
      throw new ValidationError(`${consultant.name} isn't available at that time.`, {
        start: ["Outside working hours"],
      });
    }

    const [open, duplicate, clashes] = await Promise.all([
      this.appointments.countOpenForUser(input.userId),
      this.appointments.existsOpenRequest(input.userId, consultant.id, input.start),
      this.appointments.findConfirmedOverlapping(consultant.id, interval),
    ]);

    if (duplicate) throw new ConflictError("You've already requested this exact slot.");
    if (open >= BookingPolicy.maxOpenRequestsPerClient) {
      throw new ConflictError(
        `You have ${open} open requests. Wait for one to be answered, or cancel one, before adding another.`,
      );
    }
    if (clashes.length > 0) throw new ConflictError("That slot was just booked. Please pick another time.");

    // Run the aggregate's own rules (lead time, horizon, duration) now, not after payment.
    const priceMinor = priceFor(rateFor(consultant, input.mode), input.durationMinutes);
    Appointment.request({ ...input, priceMinor, requestedStart: input.start, now: this.clock.now() });

    return { consultantId: consultant.id, consultantName: consultant.name, priceMinor };
  }

  /** Free sessions: validate and create in one go. */
  async execute(input: RequestAppointmentInput): Promise<{ id: string }> {
    const prepared = await this.prepare(input);
    const appointment = Appointment.request({
      ...input,
      priceMinor: prepared.priceMinor,
      requestedStart: input.start,
      now: this.clock.now(),
    });

    const events = await this.appointments.save(appointment);
    await this.dispatcher.dispatch(events);
    return { id: appointment.id };
  }

  /**
   * Creates the request a confirmed payment paid for. The client was checked
   * by `prepare` when they started checkout and has now paid, so the soft
   * rules (open-request limit, availability) aren't re-run: an operator can
   * reschedule or decline (which flags the payment for refund). Time rules are
   * judged against when the order was placed, not when the bank alert landed.
   *
   * Idempotent: appointments.payment_id is unique, so a second call (webhook
   * retry, poll and webhook racing) finds the existing one and does nothing.
   */
  async fulfilPaid(input: RequestAppointmentInput & { paymentId: string; priceMinor: number; orderedAt: Date }): Promise<{ created: boolean }> {
    if (await this.appointments.existsForPayment(input.paymentId)) return { created: false };

    const consultant = await this.consultants.findById(input.consultantId);
    if (!consultant) throw new NotFoundError("Mentor");

    const appointment = Appointment.request({
      userId: input.userId,
      consultantId: consultant.id,
      mode: input.mode,
      topic: input.topic,
      details: input.details,
      durationMinutes: input.durationMinutes,
      priceMinor: input.priceMinor,
      requestedStart: input.start,
      now: input.orderedAt,
      paymentId: input.paymentId,
    });

    try {
      const events = await this.appointments.save(appointment);
      await this.dispatcher.dispatch(events);
      return { created: true };
    } catch (error) {
      if (isUniqueViolation(error, "payment_id") || isUniqueViolation(error, "paymentId")) return { created: false };
      throw error;
    }
  }
}
