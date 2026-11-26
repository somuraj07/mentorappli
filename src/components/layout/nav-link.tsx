"use client";

import { Bell, CalendarCheck, House, MessagesSquare, UsersRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { NotchTabBar, type NotchItem } from "./notch-tab-bar";
import { PillNav, type PillNavItem } from "./pill-nav";

const tabs: NotchItem[] = [
  { key: "home", href: "/dashboard", label: "Home", icon: House },
  { key: "mentors", href: "/consultants", label: "Let's talk", icon: MessagesSquare },
  { key: "sessions", href: "/appointments", label: "Sessions", icon: CalendarCheck },
  { key: "alerts", href: "/notifications", label: "Alerts", icon: Bell },
];

function activeTab(pathname: string): string | null {
  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  if (pathname === "/dashboard") return "home";
  if (under("/consultants")) return "mentors";
  if (under("/appointments")) return "sessions";
  if (under("/notifications")) return "alerts";
  return null;
}

/** Notched phone bar for the client portal. */
export function ClientTabBar() {
  const pathname = usePathname();
  return <NotchTabBar items={tabs} activeKey={activeTab(pathname)} />;
}

const topItems: PillNavItem[] = [
  { href: "/dashboard", label: "Home", icon: House },
  { href: "/consultants", label: "Mentors", icon: UsersRound },
  { href: "/appointments", label: "My sessions", icon: CalendarCheck },
  { href: "/notifications", label: "Alerts", icon: Bell },
];

/** Desktop pill nav for the client portal header. */
export function ClientTopNav({ className }: { className?: string }) {
  const pathname = usePathname();
  const active = topItems.findIndex((i) =>
    i.href === "/dashboard" ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`),
  );
  return <PillNav items={topItems} activeIndex={active} className={className} />;
}
