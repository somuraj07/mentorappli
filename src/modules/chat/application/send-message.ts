import { ForbiddenError, InvalidStateError, NotFoundError, ValidationError } from "@/core/errors/app-error";
import { isAdmin, type Role } from "@/modules/identity/domain/role";
import { canPost, ChatPolicy, roomState, type RoomState } from "../domain/chat-policy";
import type { ChatMessageView, ChatNotifier, ChatRepository, ChatRoom } from "./ports";

interface Clock {
  now(): Date;
}

type ChatActor = { id: string; role: Role };

/** Clients see only their own rooms; the admin sees every room. Others get NotFound. */
export function canAccessRoom(room: Pick<ChatRoom, "userId">, actor: ChatActor) {
  return room.userId === actor.id || isAdmin(actor.role);
}

/** Which side of the conversation the actor is on in this room. */
export function sideIn(room: Pick<ChatRoom, "userId">, actor: { id: string }): "client" | "staff" {
  return room.userId === actor.id ? "client" : "staff";
}

const CLOSED_MESSAGE: Record<RoomState, string> = {
  awaiting: "The chat opens once this session is confirmed.",
  scheduled: "The chat opens 15 minutes before your session starts.",
  open: "",
  ended: "This session's chat window has ended.",
  closed: "This chat is closed.",
};

export class SendChatMessage {
  constructor(
    private readonly chats: ChatRepository,
    private readonly notifier: ChatNotifier,
    private readonly clock: Clock,
  ) {}

  async execute(input: { appointmentId: string; body: string; actor: ChatActor }): Promise<ChatMessageView> {
    const body = input.body.trim();
    if (!body) throw new ValidationError("Type a message first.", { body: ["Empty message"] });
    if (body.length > ChatPolicy.maxMessageLength) {
      throw new ValidationError(`Messages can be up to ${ChatPolicy.maxMessageLength} characters.`, { body: ["Too long"] });
    }

    const room = await this.chats.findRoom(input.appointmentId);
    if (!room || !canAccessRoom(room, input.actor)) throw new NotFoundError("Chat");
    if (room.mode !== "CHAT") throw new ForbiddenError("This session is a call, not a chat.");

    const state = roomState(room, this.clock.now());
    if (!canPost(state, sideIn(room, input.actor))) {
      throw new InvalidStateError(CLOSED_MESSAGE[state]);
    }

    const message = await this.chats.add({ appointmentId: room.id, senderId: input.actor.id, body });
    this.notifier.publish(room.id);
    return message;
  }
}

/** System lines ("Session confirmed …") posted by event subscribers. */
export class PostSystemMessage {
  constructor(
    private readonly chats: ChatRepository,
    private readonly notifier: ChatNotifier,
  ) {}

  async execute(appointmentId: string, body: string) {
    await this.chats.add({ appointmentId, senderId: null, body });
    this.notifier.publish(appointmentId);
  }
}
