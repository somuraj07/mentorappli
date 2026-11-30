import type { Metadata } from "next";
import Link from "next/link";
import { ChatRoom } from "@/components/chat/chat-room";
import { StatusBadge } from "@/components/appointments/status-badge";
import { Card, Detail } from "@/components/ui/primitives";
import { formatDate, formatMoney, formatTimeRange } from "@/lib/format";
import { loadChatRoom } from "@/modules/chat/presentation/load-room";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

export default async function AdminChatPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePortal("ADMIN");
  const { id } = await params;
  const { room, props } = await loadChatRoom(id, actor);
  const tz = actor.timezone;

  return (
    <ChatRoom
      {...props}
      header={{
        title: room.client.name,
        subtitle: room.topic,
        avatarName: room.client.name,
        avatarUrl: null,
        backHref: "/admin/chats",
      }}
      aside={
        <Card className="p-5">
          <StatusBadge status={room.status} />
          <h2 className="mt-3 text-[15px] font-semibold leading-snug">{room.topic}</h2>
          <dl className="mt-3 divide-y divide-line">
            <Detail label="Client">{room.client.name}</Detail>
            {room.scheduledStart && room.scheduledEnd ? (
              <Detail label="When">
                {formatDate(room.scheduledStart, tz)}
                <span className="block text-ink-2">{formatTimeRange(room.scheduledStart, room.scheduledEnd, tz)}</span>
              </Detail>
            ) : null}
            <Detail label="Fee">
              {formatMoney(room.priceMinor)} · {room.durationMinutes} min
            </Detail>
          </dl>
          <Link
            href={`/admin/appointments/${room.id}`}
            className="mt-4 inline-flex text-[13px] font-medium text-accent-strong hover:underline"
          >
            Manage session →
          </Link>
        </Card>
      }
    />
  );
}
