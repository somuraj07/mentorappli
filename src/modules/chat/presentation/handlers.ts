import "server-only";
import { z } from "zod";
import { defineAction } from "@/core/http/action";
import { id } from "@/core/validation/fields";
import { container } from "@/server/container";
import { ChatPolicy } from "../domain/chat-policy";

export const sendChatMessage = defineAction(
  {
    access: "authenticated",
    input: z.object({
      appointmentId: id,
      body: z.string().trim().min(1, "Type a message first").max(ChatPolicy.maxMessageLength),
    }),
  },
  async ({ appointmentId, body }, { actor }) => {
    const m = await container().chat.send.execute({ appointmentId, body, actor });
    return { ...m, createdAt: m.createdAt.toISOString() };
  },
);
