import type { Metadata } from "next";
import { NotificationList } from "@/components/notifications/notification-list";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Notifications" };

export default async function MentorNotificationsPage() {
  const actor = await requirePortal("MENTOR");
  return <NotificationList userId={actor.id} />;
}
