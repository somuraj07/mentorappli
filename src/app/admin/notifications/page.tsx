import type { Metadata } from "next";
import { NotificationList } from "@/components/notifications/notification-list";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Notifications" };

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const actor = await requirePortal("ADMIN");
  const { filter } = await searchParams;
  return (
    <NotificationList
      userId={actor.id}
      timeZone={actor.timezone}
      basePath="/admin/notifications"
      filter={filter === "unread" ? "unread" : "all"}
    />
  );
}
