"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Activity,
  CalendarCheck,
  ChevronDown,
  CircleEllipsis,
  IndianRupee,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NotchTabBar, type NotchItem } from "@/components/layout/notch-tab-bar";
import { PillNav } from "@/components/layout/pill-nav";
import { cn } from "@/lib/cn";

interface Props {
  superAdmin: boolean;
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

function isUnder(pathname: string, e: Entry) {
  return e.exact ? pathname === e.href : pathname === e.href || pathname.startsWith(`${e.href}/`);
}

function entries({ superAdmin, pendingCount, chatsWaiting }: Props) {
  const primary: Entry[] = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/requests", label: "Requests", icon: Inbox, count: pendingCount },
    { href: "/admin/chats", label: "Chats", icon: MessageSquare, count: chatsWaiting },
    { href: "/admin/appointments", label: "Sessions", icon: CalendarCheck },
  ];
  const directory: Entry[] = [
    { href: "/admin/consultants", label: "Mentors", icon: UserRound },
    { href: "/admin/users", label: superAdmin ? "Accounts" : "Clients", icon: Users },
  ];
  const owner: Entry[] = superAdmin
    ? [
        { href: "/admin/payments", label: "Payments", icon: IndianRupee },
        { href: "/admin/team", label: "Team & logins", icon: ShieldCheck },
        { href: "/admin/activity", label: "Activity log", icon: Activity },
      ]
    : [];
  return { primary, directory, owner };
}

/** Desktop: pill nav in the top bar. Super-admin pages sit in a "More" menu. */
export function AdminTopNav(props: Props & { className?: string }) {
  const pathname = usePathname();
  const { primary, directory, owner } = entries(props);
  const inline = [...primary, ...directory];
  const active = inline.findIndex((e) => isUnder(pathname, e));
  const moreActive = owner.some((e) => isUnder(pathname, e));

  return (
    <PillNav
      label="Admin"
      className={props.className}
      activeIndex={active}
      items={inline.map((e) => ({ href: e.href, label: e.label, count: e.count, icon: e.icon }))}
    >
      {owner.length ? (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger className="group relative flex items-center px-1 text-[14px] outline-none">
            <span
              className={cn(
                "flex h-9 items-center gap-1 px-3 transition-colors group-hover:text-ink group-data-[state=open]:font-medium group-data-[state=open]:text-ink",
                moreActive ? "font-medium text-ink" : "text-ink-2",
              )}
            >
              More <ChevronDown className="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
            </span>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 w-56 rounded-[var(--radius-lg)] border border-line bg-surface p-1.5 shadow-[var(--shadow-pop)] shadow-[var(--shadow-pop)] data-[state=open]:animate-pop-in"
            >
              {owner.map((e) => (
                <DropdownMenu.Item key={e.href} asChild>
                  <Link
                    href={e.href}
                    className={cn(
                      "flex h-10 items-center gap-2.5 rounded-[var(--radius-sm)] px-3 text-[14px] outline-none data-[highlighted]:bg-accent-soft data-[highlighted]:text-accent-strong",
                      isUnder(pathname, e) ? "text-ink" : "text-ink-2",
                    )}
                  >
                    <e.icon className="size-4" />
                    {e.label}
                  </Link>
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      ) : null}
    </PillNav>
  );
}

/** Phones and tablets: notched bottom bar. "More" opens a sheet with the remaining pages. */
export function AdminTabBar(props: Props) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);
  useEffect(() => setSheet(false), [pathname]);

  const { primary, directory, owner } = entries(props);
  const rest = [...directory, ...owner];
  const current = primary.find((e) => isUnder(pathname, e));
  const activeKey = current ? current.href : rest.some((e) => isUnder(pathname, e)) ? "more" : null;

  const items: NotchItem[] = [
    ...primary.map((e) => ({ key: e.href, href: e.href, label: e.label, icon: e.icon, badge: e.count })),
    { key: "more", href: "#", label: "More", icon: CircleEllipsis, onSelect: () => setSheet(true) },
  ];

  return (
    <>
      <NotchTabBar label="Admin" items={items} activeKey={activeKey} className="lg:hidden" />
      <RadixDialog.Root open={sheet} onOpenChange={setSheet}>
        <RadixDialog.Portal>
          <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-fade-in lg:hidden" />
          <RadixDialog.Content className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 mx-auto max-w-[480px] rounded-[20px] border border-line bg-surface p-3 shadow-[var(--shadow-pop)] focus:outline-none data-[state=open]:animate-pop-in lg:hidden">
            <div className="flex items-center justify-between px-2 pb-2 pt-1">
              <RadixDialog.Title className="text-[15px] font-semibold">More</RadixDialog.Title>
              <RadixDialog.Close aria-label="Close" className="grid size-9 place-items-center rounded-full text-ink-3 hover:bg-sunken">
                <X className="size-4.5" />
              </RadixDialog.Close>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {rest.map((e) => {
                const active = isUnder(pathname, e);
                return (
                  <li key={e.href}>
                    <Link
                      href={e.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-full flex-col gap-3 rounded-[12px] border p-4 text-[14px] transition-colors",
                        active ? "border-accent/30 bg-accent-soft font-medium text-accent-strong" : "border-line bg-sunken text-ink hover:border-line-strong",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 place-items-center rounded-xl",
                          active ? "bg-surface text-accent-strong" : "bg-surface text-accent",
                        )}
                      >
                        <e.icon className="size-[18px]" />
                      </span>
                      {e.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>
    </>
  );
}
