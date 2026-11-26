import Link from "next/link";
import { container } from "@/server/container";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { MarkAllReadButton } from "./mark-all-read-button";

/** Full notifications page body, shared by both portals. */
export async function NotificationList({ userId, serif }: { userId: string; serif?: boolean }) {
  const { repo } = container().notifications;
  const [items, unread] = await Promise.all([repo.listForUser(userId, 100), repo.unreadCount(userId)]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <PageHeader
        serif={serif}
        title="Notifications"
        description={unread ? `${unread} unread` : "You're all caught up."}
        actions={unread ? <MarkAllReadButton /> : undefined}
      />
      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <EmptyState title="No notifications yet" description="Updates about your sessions will show up here." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((n) => {
              const body = (
                <div className="flex gap-3 px-5 py-4">
                  <span aria-hidden className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-accent")} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className={cn("text-sm", n.readAt ? "text-ink-2" : "font-medium")}>{n.title}</p>
                      <time className="shrink-0 text-[12px] text-ink-3" dateTime={n.createdAt.toISOString()}>
                        {formatRelative(n.createdAt)}
                      </time>
                    </div>
                    <p className="mt-0.5 text-[13px] text-ink-2">{n.body}</p>
                  </div>
                </div>
              );
              return (
                <li key={n.id}>
                  {n.href ? (
                    <Link href={n.href} className="block transition-colors hover:bg-paper">
                      {body}
                    </Link>
                  ) : (
                    body
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
