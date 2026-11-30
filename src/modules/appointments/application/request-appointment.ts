import { isUniqueViolation } from "@/core/db/errors";
import { ConflictError, InvalidStateError, NotFoundError } from "@/core/errors/app-error";
import { addMinutes } from "@/core/time/zoned";
import { priceFor, rateFor, type BookingKind, type SessionMode } from "@/modules/consultants/domain/consultant";
import { Appointment } from "../domain/appointment";
import { BookingPolicy } from "../domain/policy";
import type { AppointmentRepository, Clock, ConsultantLookup, EventDispatcher } from "./ports";

export interface RequestAppointmentInput {
  userId: string;
  consultantId: string;
  mode: SessionMode;
  kind: BookingKind;
  /** Standard: 1–3 times the client offers. Emergency: empty (it's "now"). */
  starts: Date[];
  durationMinutes: number;
  topic: string;
  details: string | null;
}

export interface PreparedRequest {
  consultantId: string;
  priceMinor: number;
}

/**
 * A client asks for a session. Standard requests offer up to three times;
 * nothing is reserved until the admin confirms one. Emergency requests ask
 * to talk now. Requests that could never be honoured are rejected up front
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
    if (!consultant) throw new NotFoundError("Practice");
    if (!consultant.isActive) throw new InvalidStateError("Bookings are closed right now. Please check back soon.");

    const priceMinor = priceFor(rateFor(consultant, input.mode, input.kind), input.durationMinutes);
    const now = this.clock.now();

    if (input.kind === "EMERGENCY") {
      // Any time of day; the admin accepts (and starts it) or declines (refund).
      const open = await this.appointments.countOpenForUser(input.userId);
      if (open >= BookingPolicy.maxOpenRequestsPerClient) {
        throw new ConflictError(`You have ${open} open requests. Wait for one to be answered, or cancel one, before adding another.`);
      }
      Appointment.request({ ...input, priceMinor, preferredStarts: [], now });
      return { consultantId: consultant.id, priceMinor };
    }

    // Aggregate rules first (count, lead time, horizon, duration), then the schedule.
    const draft = Appointment.request({ ...input, priceMinor, preferredStarts: input.starts, now }).snapshot();
    // Clients may offer any time they like (not only inside the weekly hours): the admin picks one or sets another.
    const intervals = draft.preferredStarts.map((start) => ({ start, end: addMinutes(start, input.durationMinutes) }));

    const [open, duplicate, clashes] = await Promise.all([
      this.appointments.countOpenForUser(input.userId),
      this.appointments.existsOpenRequest(input.userId, consultant.id, draft.requestedStart),
      Promise.all(intervals.map((i) => this.appointments.findConfirmedOverlapping(consultant.id, i))),
    ]);

    if (duplicate) throw new ConflictError("You've already requested this exact slot.");
    if (open >= BookingPolicy.maxOpenRequestsPerClient) {
      throw new ConflictError(
        `You have ${open} open requests. Wait for one to be answered, or cancel one, before adding another.`,
      );
    }
    if (clashes.some((c) => c.length > 0)) throw new ConflictError("One of those times was just booked. Please pick another.");

    return { consultantId: consultant.id, priceMinor };
  }

  /** Free sessions: validate and create in one go. */
  async execute(input: RequestAppointmentInput): Promise<{ id: string }> {
    const prepared = await this.prepare(input);
    const appointment = Appointment.request({
      ...input,
      priceMinor: prepared.priceMinor,
      preferredStarts: input.starts,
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
    if (!consultant) throw new NotFoundError("Practice");

    const appointment = Appointment.request({
      userId: input.userId,
      consultantId: consultant.id,
      mode: input.mode,
      kind: input.kind,
      topic: input.topic,
      details: input.details,
      durationMinutes: input.durationMinutes,
      priceMinor: input.priceMinor,
      preferredStarts: input.starts,
      // Emergencies are "now" as of payment; standard time rules are judged at order time.
      now: input.kind === "EMERGENCY" ? this.clock.now() : input.orderedAt,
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
