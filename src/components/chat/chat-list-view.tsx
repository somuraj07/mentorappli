import { Search } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/form-controls";
import { Avatar, Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRelative } from "@/lib/format";
import { roomState } from "@/modules/chat/domain/chat-policy";
import { container } from "@/server/container";

/** Chat inbox. Admin portal: every mentor. Mentor portal: `consultantId` scopes it to theirs. */
export async function ChatListView({
  basePath,
  timeZone,
  sp,
  consultantId,
}: {
  basePath: string;
  timeZone: string;
  sp: { scope?: string; q?: string };
  consultantId?: string;
}) {
  const scope = sp.scope === "all" ? "all" : "active";
  const q = sp.q?.slice(0, 100);
  const rooms = await container().chat.repo.listRooms({ scope, search: q, take: 100, consultantId });
  const now = new Date();

  // Rooms waiting on us float to the top.
  const sorted = [...rooms].sort((a, b) => {
    const wa = a.lastMessage?.fromClient ? 1 : 0;
    const wb = b.lastMessage?.fromClient ? 1 : 0;
    if (wa !== wb) return wb - wa;
    const ta = a.lastMessage?.createdAt.getTime() ?? a.scheduledStart?.getTime() ?? 0;
    const tb = b.lastMessage?.createdAt.getTime() ?? b.scheduledStart?.getTime() ?? 0;
    return scope === "active" ? ta - tb : tb - ta;
  });
  const waiting = rooms.filter((r) => r.lastMessage?.fromClient && r.status === "CONFIRMED").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Chats"
        description={waiting ? `${waiting} ${waiting === 1 ? "client is" : "clients are"} waiting for a reply.` : "Live chat sessions with clients."}
      />

      <SegmentedNav
        items={[
          { href: `${basePath}/chats`, label: "Active", active: scope === "active" },
          { href: `${basePath}/chats?scope=all`, label: "All chats", active: scope === "all" },
        ]}
      />

      <Card className="overflow-hidden">
        <form action={`${basePath}/chats`} className="border-b border-line px-4 py-3 sm:px-5">
          {scope === "all" ? <input type="hidden" name="scope" value="all" /> : null}
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input name="q" defaultValue={q} placeholder="Search client, mentor or topic" className="pl-8" aria-label="Search chats" />
          </div>
        </form>

        {sorted.length === 0 ? (
          <EmptyState
            title={scope === "active" ? "No active chats" : "No chats yet"}
            description="Chat sessions appear here once a chat request is confirmed."
          />
        ) : (
          <ul className="divide-y divide-line">
            {sorted.map((r) => {
              const state = roomState(r, now);
              const needsReply = r.lastMessage?.fromClient && r.status === "CONFIRMED";
              return (
                <li key={r.id}>
                  <Link href={`${basePath}/chats/${r.id}`} className="flex gap-3 px-4 py-3.5 transition-colors hover:bg-paper sm:px-5">
                    <div className="relative">
                      <Avatar name={r.client.name} size={42} />
                      {state === "open" ? (
                        <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-success" aria-label="Live" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className={cn("truncate text-[14.5px]", needsReply ? "font-semibold" : "font-medium")}>{r.client.name}</p>
                        <span className="truncate text-[12.5px] text-ink-3">with {r.consultant.name}</span>
                        <span className="ml-auto shrink-0 text-[12px] text-ink-3">
                          {r.lastMessage ? formatRelative(r.lastMessage.createdAt, now) : r.scheduledStart ? formatDateTime(r.scheduledStart, timeZone) : ""}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-ink-2">{r.topic}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <p className={cn("min-w-0 flex-1 truncate text-[13px]", needsReply ? "text-ink" : "text-ink-3")}>
                          {r.lastMessage
                            ? `${r.lastMessage.system ? "" : r.lastMessage.fromClient ? "" : "You/team: "}${r.lastMessage.body.replace(/\{\{t:[^}]+\}\}/g, "the scheduled time")}`
                            : "No messages yet"}
                        </p>
                        {needsReply ? <Badge tone="accent">Reply</Badge> : null}
                        {state === "scheduled" && r.scheduledStart ? (
                          <Badge tone="info">{formatDateTime(r.scheduledStart, timeZone)}</Badge>
                        ) : null}
                        {r.status !== "CONFIRMED" ? <Badge>{r.status.toLowerCase()}</Badge> : null}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
