"use server";

// Thin, explicit server-action boundary. Validation, auth and error mapping
// live in ./handlers (built with defineAction); this file only exposes them.

import * as handlers from "./handlers";

type Input = FormData | Record<string, unknown>;

export async function requestAppointment(input: Input): Promise<Awaited<ReturnType<typeof handlers.requestAppointment>>> {
  return handlers.requestAppointment(input);
}

export async function getBookableSlots(input: Input): Promise<Awaited<ReturnType<typeof handlers.getBookableSlots>>> {
  return handlers.getBookableSlots(input);
}

export async function cancelMyAppointment(input: Input): Promise<Awaited<ReturnType<typeof handlers.cancelMyAppointment>>> {
  return handlers.cancelMyAppointment(input);
}

export async function checkSlotAvailability(input: Input): Promise<Awaited<ReturnType<typeof handlers.checkSlotAvailability>>> {
  return handlers.checkSlotAvailability(input);
}

export async function scheduleAppointment(input: Input): Promise<Awaited<ReturnType<typeof handlers.scheduleAppointment>>> {
  return handlers.scheduleAppointment(input);
}

export async function declineAppointment(input: Input): Promise<Awaited<ReturnType<typeof handlers.declineAppointment>>> {
  return handlers.declineAppointment(input);
}

export async function cancelAppointmentAsAdmin(input: Input): Promise<Awaited<ReturnType<typeof handlers.cancelAppointmentAsAdmin>>> {
  return handlers.cancelAppointmentAsAdmin(input);
}

export async function completeAppointment(input: Input): Promise<Awaited<ReturnType<typeof handlers.completeAppointment>>> {
  return handlers.completeAppointment(input);
}
