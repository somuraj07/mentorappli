import { ForbiddenError, InvalidStateError, NotFoundError, ValidationError } from "@/core/errors/app-error";
import { canOperateConsultant, type ScopedActor } from "@/modules/identity/domain/scope";
import { canPost, ChatPolicy, roomState, type RoomState } from "../domain/chat-policy";
import type { ChatMessageView, ChatNotifier, ChatRepository, ChatRoom } from "./ports";

interface Clock {
  now(): Date;
}

/**
 * Clients see only their own rooms; staff see every room; a mentor sees the
 * rooms of their own profile. Others get NotFound.
 */
export function canAccessRoom(room: Pick<ChatRoom, "userId" | "consultant">, actor: ScopedActor) {
  return room.userId === actor.id || canOperateConsultant(actor, room.consultant.id);
}

/** Which side of the conversation the actor is on in this room. */
export function sideIn(room: Pick<ChatRoom, "userId">, actor: { id: string }): "client" | "staff" {
  return room.userId === actor.id ? "client" : "staff";
}

/**
 * Clients talk to their mentor. Whoever answers on the business side (the
 * mentor, an admin, or a super admin stepping in) appears under the mentor's
 * name, so the conversation reads as one relationship.
 */
export function presentForViewer<M extends ChatMessageView>(message: M, room: Pick<ChatRoom, "userId" | "consultant">, viewerSide: "client" | "staff"): M {
  if (viewerSide !== "client" || !message.sender || message.sender.id === room.userId) return message;
  return { ...message, sender: { id: message.sender.id, name: room.consultant.name, role: "MENTOR" } };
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

  async execute(input: { appointmentId: string; body: string; actor: ScopedActor }): Promise<ChatMessageView> {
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
    return presentForViewer(message, room, sideIn(room, input.actor));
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
