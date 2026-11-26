import type { Metadata } from "next";
import { NotificationList } from "@/components/notifications/notification-list";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const actor = await requirePortal("USER");
  return <NotificationList userId={actor.id} serif />;
}
