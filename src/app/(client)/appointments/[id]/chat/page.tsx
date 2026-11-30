import type { Metadata } from "next";
import { ChatRoom } from "@/components/chat/chat-room";
import { BUSINESS } from "@/config/business";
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
        title: room.topic,
        subtitle: room.scheduledStart ? `Your mentor · ${formatDateTime(room.scheduledStart, actor.timezone)}` : "Your mentor",
        avatarName: BUSINESS.brand,
        avatarUrl: null,
        backHref: `/appointments/${room.id}`,
      }}
    />
  );
}
