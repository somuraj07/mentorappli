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
import { CacheKeys, cached } from "@/core/cache/app-cache";
import { container } from "@/server/container";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePortal("USER");
  // Header menu details, cached (memory + Redis); user writes clear it via forgetUser.
  const menu = await cached(CacheKeys.menu(actor.id), 300, async () => {
    const user = await container().identity.users.findById(actor.id);
    return user ? { name: user.name, avatarUrl: user.avatarUrl, completion: profileCompletion(user) } : null;
  });

  return (
    <div className="flex min-h-dvh flex-col">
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
              name={menu?.name ?? actor.name}
              email={actor.email}
              completion={menu?.completion}
              avatarUrl={menu?.avatarUrl ?? null}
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

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-32 pt-5 sm:px-6 sm:pt-8 md:pb-10 lg:pt-10">{children}</main>
      {/* Desktop only, pinned to the bottom of short pages. Phones end at the tab bar. */}
      <RouteHidden paths={["/book"]}>
        <SiteFooter className="hidden md:block" />
      </RouteHidden>
      <ClientTabBar />
    </div>
  );
}
