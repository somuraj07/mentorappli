import type { Metadata } from "next";
import { NotificationList } from "@/components/notifications/notification-list";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Notifications" };

export default async function AdminNotificationsPage() {
  const actor = await requirePortal("STAFF");
  return <NotificationList userId={actor.id} />;
}
