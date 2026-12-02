import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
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
        <Card className="animate-rise p-5 [animation-delay:120ms]">
          <StatusBadge status={room.status} />
          <h2 className="font-display mt-3 text-[20px] leading-snug">{room.topic}</h2>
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
            className="group mt-4 inline-flex items-center gap-1 rounded-full border border-line px-3.5 py-1.5 text-[13px] font-medium text-accent-strong transition-colors hover:border-accent/40 hover:bg-accent-soft"
          >
            Manage session <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Card>
      }
    />
  );
}
