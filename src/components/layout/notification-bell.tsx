import { container } from "@/server/container";
import { NotificationMenu } from "./notification-menu";

/** Server half: loads data, hands plain JSON to the client menu. */
export async function NotificationBell({ userId, allHref }: { userId: string; allHref: string }) {
  const { repo } = container().notifications;
  const [items, unread] = await Promise.all([repo.listForUser(userId, 8), repo.unreadCount(userId)]);

  return (
    <NotificationMenu
      allHref={allHref}
      unread={unread}
      items={items.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        href: n.href,
        read: n.readAt !== null,
        createdAt: n.createdAt.toISOString(),
      }))}
    />
  );
}
