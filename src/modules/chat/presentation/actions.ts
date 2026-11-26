"use server";

import * as handlers from "./handlers";

type Input = FormData | Record<string, unknown>;

export async function sendChatMessage(input: Input): Promise<Awaited<ReturnType<typeof handlers.sendChatMessage>>> {
  return handlers.sendChatMessage(input);
}
