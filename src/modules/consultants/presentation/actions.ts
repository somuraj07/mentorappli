"use server";

// Thin, explicit server-action boundary. Validation, auth and error mapping
// live in ./handlers (built with defineAction); this file only exposes them.

import * as handlers from "./handlers";

type Input = FormData | Record<string, unknown>;

export async function saveConsultant(input: Input): Promise<Awaited<ReturnType<typeof handlers.saveConsultant>>> {
  return handlers.saveConsultant(input);
}

export async function saveAvailability(input: Input): Promise<Awaited<ReturnType<typeof handlers.saveAvailability>>> {
  return handlers.saveAvailability(input);
}

export async function setMyListing(input: Input): Promise<Awaited<ReturnType<typeof handlers.setMyListing>>> {
  return handlers.setMyListing(input);
}

export async function saveMyProfile(input: Input): Promise<Awaited<ReturnType<typeof handlers.saveMyProfile>>> {
  return handlers.saveMyProfile(input);
}
