import { CacheKeys, cached } from "@/core/cache/app-cache";
import { container } from "@/server/container";
import { NotificationMenu } from "./notification-menu";

/** Server half: loads data, hands plain JSON to the client menu. */
export async function NotificationBell({ userId, allHref }: { userId: string; allHref: string }) {
  // Cached as plain JSON (memory + Redis); the notification repository clears it on every write.
  const { items, unread } = await cached(CacheKeys.bell(userId), 120, async () => {
    const { repo } = container().notifications;
    const [rows, count] = await Promise.all([repo.listForUser(userId, 8), repo.unreadCount(userId)]);
    return {
      unread: count,
      items: rows.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        href: n.href,
        read: n.readAt !== null,
        createdAt: n.createdAt.toISOString(),
      })),
    };
  });

  return <NotificationMenu allHref={allHref} unread={unread} items={items} />;
}
