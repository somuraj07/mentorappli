import { AppHeader, HeaderDivider } from "@/components/layout/app-header";
import type { Metadata } from "next";
import { AdminTabBar, AdminTopNav } from "@/components/admin/admin-nav";
import { Brand } from "@/components/layout/brand";
import { NotificationBell } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { CacheKeys, cached } from "@/core/cache/app-cache";
import { container } from "@/server/container";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Shaakyia" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePortal("ADMIN");
  // Badge counts, cached (memory + Redis); appointment saves and new chat messages clear them.
  const nav = await cached(CacheKeys.adminNav, 30, async () => {
    const [counts, chatsWaiting] = await Promise.all([
      container().appointments.queries.countByStatus(),
      container().chat.repo.countAwaitingReply(),
    ]);
    return { pendingCount: counts.PENDING, chatsWaiting };
  });

  return (
    <div className="min-h-dvh [--bar-space:6rem] lg:[--bar-space:0rem]">
      <AppHeader
        brand={<Brand href="/admin" suffix="Admin" />}
        nav={<AdminTopNav {...nav} />}
        actions={
          <>
            <NotificationBell userId={actor.id} allHref="/admin/notifications" />
            <HeaderDivider />
            <UserMenu name={actor.name} email={actor.email} />
          </>
        }
      />

      <main id="main" className="mx-auto max-w-7xl px-4 py-6 pb-32 sm:px-6 sm:py-8 lg:pb-10">{children}</main>
      <AdminTabBar {...nav} />
    </div>
  );
}
