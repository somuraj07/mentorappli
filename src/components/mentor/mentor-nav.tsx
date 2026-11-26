"use client";

import { CalendarCheck, LayoutDashboard, MessageSquare, UserRound, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { NotchTabBar } from "@/components/layout/notch-tab-bar";
import { PillNav } from "@/components/layout/pill-nav";

interface Props {
  pendingCount: number;
  chatsWaiting: number;
}

interface Entry {
  href: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  exact?: boolean;
}

const entries = ({ pendingCount, chatsWaiting }: Props): Entry[] => [
  { href: "/mentor", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/mentor/appointments", label: "Sessions", icon: CalendarCheck, count: pendingCount },
  { href: "/mentor/chats", label: "Chats", icon: MessageSquare, count: chatsWaiting },
  { href: "/mentor/profile", label: "Profile", icon: UserRound },
];

const isUnder = (pathname: string, e: Entry) => (e.exact ? pathname === e.href : pathname === e.href || pathname.startsWith(`${e.href}/`));

export function MentorTopNav(props: Props & { className?: string }) {
  const pathname = usePathname();
  const items = entries(props);
  return (
    <PillNav
      label="Mentor"
      className={props.className}
      activeIndex={items.findIndex((e) => isUnder(pathname, e))}
      items={items.map((e) => ({ href: e.href, label: e.label, count: e.count, icon: e.icon }))}
    />
  );
}

export function MentorTabBar(props: Props) {
  const pathname = usePathname();
  const items = entries(props);
  const active = items.find((e) => isUnder(pathname, e));
  return (
    <NotchTabBar
      label="Mentor"
      className="lg:hidden"
      activeKey={active?.href ?? null}
      items={items.map((e) => ({ key: e.href, href: e.href, label: e.label, icon: e.icon, badge: e.count }))}
    />
  );
}
