import { AppHeader, HeaderDivider } from "@/components/layout/app-header";
import type { Metadata } from "next";
import { Brand } from "@/components/layout/brand";
import { NotificationBell } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";
import { MentorTabBar, MentorTopNav } from "@/components/mentor/mentor-nav";
import { Alert } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: { default: "Mentor", template: "%s · Mentor · Shaakyia" } };

export default async function MentorLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePortal("MENTOR");
  const consultantId = actor.consultantId;

  const [counts, chatsWaiting] = consultantId
    ? await Promise.all([
        container().appointments.queries.countByStatus(consultantId),
        container().chat.repo.countAwaitingReply(consultantId),
      ])
    : [null, 0];
  const nav = { pendingCount: counts?.PENDING ?? 0, chatsWaiting };

  return (
    <div className="min-h-dvh [--bar-space:6rem] lg:[--bar-space:0rem]">
      <AppHeader
        brand={<Brand href="/mentor" suffix="Mentor" />}
        nav={consultantId ? <MentorTopNav {...nav} /> : null}
        actions={
          <>
            <NotificationBell userId={actor.id} allHref="/mentor/notifications" />
            <HeaderDivider />
            <UserMenu name={actor.name} email={actor.email} />
          </>
        }
      />

      <main id="main" className="mx-auto max-w-7xl px-4 py-6 pb-32 sm:px-6 sm:py-8 lg:pb-10">
        {consultantId ? (
          children
        ) : (
          <Alert tone="warning" title="Your login isn't linked to a mentor profile">
            Ask the super admin to issue your login from your mentor profile page.
          </Alert>
        )}
      </main>
      {consultantId ? <MentorTabBar {...nav} /> : null}
    </div>
  );
}
