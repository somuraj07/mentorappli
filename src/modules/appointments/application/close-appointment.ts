import { ConcurrencyError, NotFoundError } from "@/core/errors/app-error";
import { isOperator } from "@/modules/identity/domain/role";
import { canOperateConsultant, type ScopedActor } from "@/modules/identity/domain/scope";
import type { Appointment } from "../domain/appointment";
import type { AppointmentRepository, Clock, EventDispatcher } from "./ports";

/** Shared load → mutate → persist → dispatch skeleton for single-step transitions. */
abstract class Transition<I extends { appointmentId: string; expectedVersion?: number }> {
  constructor(
    protected readonly appointments: AppointmentRepository,
    protected readonly dispatcher: EventDispatcher,
    protected readonly clock: Clock,
  ) {}

  async execute(input: I): Promise<void> {
    const appointment = await this.appointments.findById(input.appointmentId);
    if (!appointment || !this.canSee(appointment, input)) throw new NotFoundError("Appointment");
    if (input.expectedVersion !== undefined && appointment.version !== input.expectedVersion) {
      throw new ConcurrencyError();
    }

    this.apply(appointment, input);

    const events = await this.appointments.save(appointment);
    await this.dispatcher.dispatch(events);
  }

  /** Ownership rule. Unauthorised callers get NotFound so ids can't be probed. */
  protected canSee(_appointment: Appointment, _input: I): boolean {
    return true;
  }

  protected abstract apply(appointment: Appointment, input: I): void;
}

export class DeclineAppointment extends Transition<{ appointmentId: string; expectedVersion: number; reason: string }> {
  protected apply(appointment: Appointment, input: { reason: string }) {
    appointment.decline(input.reason);
  }
}

export class CompleteAppointment extends Transition<{ appointmentId: string; expectedVersion: number }> {
  protected apply(appointment: Appointment) {
    appointment.complete(this.clock.now());
  }
}

type CancelInput = {
  appointmentId: string;
  expectedVersion?: number;
  reason: string | null;
  actor: ScopedActor;
};

export class CancelAppointment extends Transition<CancelInput> {
  protected canSee(appointment: Appointment, input: CancelInput) {
    return canOperateConsultant(input.actor, appointment.consultantId) || appointment.userId === input.actor.id;
  }

  protected apply(appointment: Appointment, input: CancelInput) {
    appointment.cancel({
      // Staff and the session's own mentor cancel on the business side.
      by: isOperator(input.actor.role) && appointment.userId !== input.actor.id ? "ADMIN" : "CLIENT",
      reason: input.reason,
      now: this.clock.now(),
    });
  }
}
