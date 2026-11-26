import type { Role } from "@/modules/identity/domain/role";
import type { RoomTiming } from "../domain/chat-policy";

export interface ChatMessageView {
  id: string;
  body: string;
  createdAt: Date;
  sender: { id: string; name: string; role: Role } | null; // null = system message
}

export interface ChatRoom extends RoomTiming {
  id: string; // appointment id
  userId: string;
  mode: "CHAT" | "CALL";
  topic: string;
  durationMinutes: number;
  priceMinor: number;
  client: { id: string; name: string };
  consultant: { id: string; name: string; headline: string; avatarUrl: string | null };
}

export interface ChatRoomListItem {
  id: string;
  topic: string;
  status: RoomTiming["status"];
  scheduledStart: Date | null;
  scheduledEnd: Date | null;
  client: { id: string; name: string };
  consultant: { id: string; name: string; avatarUrl: string | null };
  messageCount: number;
  lastMessage: { body: string; createdAt: Date; fromClient: boolean; system: boolean } | null;
}

export interface ChatRepository {
  findRoom(appointmentId: string): Promise<ChatRoom | null>;
  listMessages(appointmentId: string, options?: { after?: Date; limit?: number }): Promise<ChatMessageView[]>;
  add(message: { appointmentId: string; senderId: string | null; body: string }): Promise<ChatMessageView>;
  roomStatus(appointmentId: string): Promise<RoomTiming | null>;
  listRooms(filter: { scope: "active" | "all"; search?: string; take: number; consultantId?: string }): Promise<ChatRoomListItem[]>;
  countAwaitingReply(consultantId?: string): Promise<number>;
  stats(since: Date): Promise<{ messages: number; activeRooms: number }>;
}

/** Wakes up open streams when a room gets a new message. */
export interface ChatNotifier {
  publish(appointmentId: string): void;
  subscribe(appointmentId: string, listener: () => void): () => void;
}
