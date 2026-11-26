"use server";

// Thin, explicit server-action boundary. Validation, auth and error mapping
// live in ./handlers (built with defineAction); this file only exposes them.

import * as handlers from "./handlers";

type Input = FormData | Record<string, unknown>;

export async function submitUtr(input: Input): Promise<Awaited<ReturnType<typeof handlers.submitUtr>>> {
  return handlers.submitUtr(input);
}

export async function resolveRefund(input: Input): Promise<Awaited<ReturnType<typeof handlers.resolveRefund>>> {
  return handlers.resolveRefund(input);
}
