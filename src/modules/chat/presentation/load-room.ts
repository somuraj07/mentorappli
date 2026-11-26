import "server-only";
import { notFound } from "next/navigation";
import type { Actor } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";
import { canAccessRoom, presentForViewer, sideIn } from "../application/send-message";
import { closesAt, opensAt, roomState } from "../domain/chat-policy";

/** Everything a chat page needs, already authorised and serialised for the client component. */
export async function loadChatRoom(appointmentId: string, actor: Actor) {
  const { repo } = container().chat;
  const room = await repo.findRoom(appointmentId);
  if (!room || room.mode !== "CHAT" || !canAccessRoom(room, actor)) notFound();

  const messages = await repo.listMessages(room.id, { limit: 300 });
  const side = sideIn(room, actor);
  return {
    room,
    props: {
      appointmentId: room.id,
      viewer: { id: actor.id, side, timeZone: actor.timezone },
      initialMessages: messages.map((m) => ({ ...presentForViewer(m, room, side), createdAt: m.createdAt.toISOString() })),
      initialState: roomState(room, new Date()),
      window: {
        opensAt: room.scheduledStart ? opensAt(room.scheduledStart).toISOString() : null,
        closesAt: room.scheduledEnd ? closesAt(room.scheduledEnd).toISOString() : null,
      },
    },
  };
}
