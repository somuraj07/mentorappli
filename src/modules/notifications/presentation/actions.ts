"use server";

// Thin, explicit server-action boundary. Validation, auth and error mapping
// live in ./handlers (built with defineAction); this file only exposes them.

import * as handlers from "./handlers";

type Input = FormData | Record<string, unknown>;

export async function markNotificationsRead(input: Input): Promise<Awaited<ReturnType<typeof handlers.markNotificationsRead>>> {
  return handlers.markNotificationsRead(input);
}
