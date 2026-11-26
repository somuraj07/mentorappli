import { AppHeader, HeaderDivider } from "@/components/layout/app-header";
import type { Metadata } from "next";
import { AdminTabBar, AdminTopNav } from "@/components/admin/admin-nav";
import { Brand } from "@/components/layout/brand";
import { NotificationBell } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";
import { isSuperAdmin } from "@/modules/identity/domain/role";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Shaakyia" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePortal("STAFF");
  const [counts, chatsWaiting] = await Promise.all([
    container().appointments.queries.countByStatus(),
    container().chat.repo.countAwaitingReply(),
  ]);
  const nav = {
    superAdmin: isSuperAdmin(actor.role),
    pendingCount: counts.PENDING,
    chatsWaiting,
  };

  return (
    <div className="min-h-dvh [--bar-space:6rem] lg:[--bar-space:0rem]">
      <AppHeader
        brand={<Brand href="/admin" suffix={nav.superAdmin ? "Super admin" : "Admin"} />}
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
