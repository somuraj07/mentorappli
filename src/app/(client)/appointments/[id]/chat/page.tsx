import type { Metadata } from "next";
import { ChatRoom } from "@/components/chat/chat-room";
import { formatDateTime } from "@/lib/format";
import { loadChatRoom } from "@/modules/chat/presentation/load-room";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

export default async function ClientChatPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePortal("USER");
  const { id } = await params;
  const { room, props } = await loadChatRoom(id, actor);

  return (
    <ChatRoom
      {...props}
      header={{
        title: room.consultant.name,
        subtitle: room.scheduledStart ? `${room.topic} · ${formatDateTime(room.scheduledStart, actor.timezone)}` : room.topic,
        avatarName: room.consultant.name,
        avatarUrl: room.consultant.avatarUrl,
        backHref: `/appointments/${room.id}`,
      }}
    />
  );
}
