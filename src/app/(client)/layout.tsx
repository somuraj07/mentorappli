import { AppHeader, HeaderDivider } from "@/components/layout/app-header";
import { MessagesSquare } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { ClientTabBar, ClientTopNav } from "@/components/layout/nav-link";
import { NotificationBell } from "@/components/layout/notification-bell";
import { RouteHidden } from "@/components/layout/route-hidden";
import { SiteFooter } from "@/components/layout/site-footer";
import { UserMenu } from "@/components/layout/user-menu";
import { ButtonLink } from "@/components/ui/button";
import { profileCompletion } from "@/modules/identity/domain/profile";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePortal("USER");
  const user = await container().identity.users.findById(actor.id);
  const completion = user ? profileCompletion(user) : undefined;

  return (
    <div className="min-h-dvh">
      <AppHeader
        width="max-w-6xl"
        navFrom="md"
        brand={<Brand href="/dashboard" />}
        nav={<ClientTopNav />}
        actions={
          <>
            <ButtonLink href="/book" size="sm" className="mr-2 hidden h-9 rounded-full px-4 lg:inline-flex">
              <MessagesSquare /> Let&apos;s talk
            </ButtonLink>
            <NotificationBell userId={actor.id} allHref="/notifications" />
            <HeaderDivider />
            <UserMenu
              name={user?.name ?? actor.name}
              email={actor.email}
              completion={completion}
              avatarUrl={user?.avatarUrl ?? null}
              profileHref="/profile"
              links={[
                { href: "/profile", label: "My profile", icon: "profile" },
                { href: "/appointments", label: "My sessions", icon: "sessions" },
                { href: "/notifications", label: "Notifications", icon: "notifications" },
                { href: "/settings", label: "Settings & privacy", icon: "settings" },
              ]}
            />
          </>
        }
      />

      <main id="main" className="mx-auto max-w-6xl px-4 pb-32 pt-5 sm:px-6 sm:pt-8 md:pb-10 lg:pt-10">{children}</main>
      <RouteHidden paths={["/book"]}>
        <SiteFooter className="pb-28 md:pb-0" />
      </RouteHidden>
      <ClientTabBar />
    </div>
  );
}
