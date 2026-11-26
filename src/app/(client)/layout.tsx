import { AppHeader, HeaderDivider } from "@/components/layout/app-header";
import { MessagesSquare } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { ClientTabBar, ClientTopNav } from "@/components/layout/nav-link";
import { NotificationBell } from "@/components/layout/notification-bell";
import { SiteFooter } from "@/components/layout/site-footer";
import { UserMenu } from "@/components/layout/user-menu";
import { ButtonLink } from "@/components/ui/button";
import { requirePortal } from "@/modules/identity/presentation/guards";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePortal("USER");

  return (
    <div className="min-h-dvh">
      <AppHeader
        width="max-w-6xl"
        navFrom="md"
        brand={<Brand href="/dashboard" />}
        nav={<ClientTopNav />}
        actions={
          <>
            <ButtonLink href="/consultants" size="sm" className="mr-2 hidden h-9 px-3.5 lg:inline-flex">
              <MessagesSquare /> Let&apos;s talk
            </ButtonLink>
            <NotificationBell userId={actor.id} allHref="/notifications" />
            <HeaderDivider />
            <UserMenu name={actor.name} email={actor.email} links={[
              { href: "/notifications", label: "Notifications" },
              { href: "/settings", label: "Settings & privacy" },
            ]} />
          </>
        }
      />

      <main id="main" className="mx-auto max-w-6xl px-4 py-8 pb-32 sm:px-6 sm:py-10 md:pb-10">{children}</main>
      <SiteFooter className="pb-28 md:pb-0" />
      <ClientTabBar />
    </div>
  );
}
