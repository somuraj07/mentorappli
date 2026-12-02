"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Activity,
  CalendarCheck,
  ChevronDown,
  CircleEllipsis,
  IndianRupee,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  MessageSquare,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NotchTabBar, type NotchItem } from "@/components/layout/notch-tab-bar";
import { PillNav, pillClass } from "@/components/layout/pill-nav";
import { cn } from "@/lib/cn";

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
  /** Shorter label for the phone tab bar. */
  short?: string;
}

function isUnder(pathname: string, e: Entry) {
  return e.exact ? pathname === e.href : pathname === e.href || pathname.startsWith(`${e.href}/`);
}

function entries({ pendingCount, chatsWaiting }: Props) {
  const primary: Entry[] = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/requests", label: "Requests", icon: Inbox, count: pendingCount },
    { href: "/admin/chats", label: "Chats", icon: MessageSquare, count: chatsWaiting },
    { href: "/admin/appointments", label: "Sessions", icon: CalendarCheck },
  ];
  const directory: Entry[] = [
    { href: "/admin/users", label: "Clients", icon: Users },
    { href: "/admin/settings", label: "Prices & hours", short: "Hours", icon: Settings },
  ];
  const owner: Entry[] = [
    { href: "/admin/payments", label: "Payments", icon: IndianRupee },
    { href: "/admin/activity", label: "Activity log", short: "Activity", icon: Activity },
  ];
  return { primary, directory, owner };
}

/** Desktop: a segmented track in the top bar. The four daily pages sit inline; the rest live in a grouped "More" menu. */
export function AdminTopNav(props: Props & { className?: string }) {
  const pathname = usePathname();
  const { primary, directory, owner } = entries(props);
  const active = primary.findIndex((e) => isUnder(pathname, e));
  const groups = [
    { label: "Manage", items: directory },
    { label: "Records", items: owner },
  ];
  const current = [...directory, ...owner].find((e) => isUnder(pathname, e));

  return (
    <PillNav
      label="Admin"
      className={props.className}
      activeIndex={active}
      items={primary.map((e) => ({ href: e.href, label: e.label, count: e.count, icon: e.icon }))}
    >
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className={cn(pillClass(!!current), "data-[state=open]:bg-surface data-[state=open]:text-ink")}>
          {current ? (
            <>
              <current.icon className="hidden size-4 text-accent xl:block" strokeWidth={2} />
              {current.label}
            </>
          ) : (
            <>
              <LayoutGrid className="hidden size-4 text-ink-3 xl:block" strokeWidth={1.75} />
              More
            </>
          )}
          <ChevronDown className="size-3.5 text-ink-3 transition-transform duration-300 group-data-[state=open]:rotate-180" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={10}
            className="z-50 w-64 origin-[var(--radix-dropdown-menu-content-transform-origin)] overflow-hidden rounded-[20px] border border-line bg-surface p-2 shadow-[var(--shadow-pop)] data-[state=open]:animate-pop-in"
          >
            {groups.map((g, gi) => (
              <DropdownMenu.Group key={g.label} className={cn(gi > 0 && "mt-1 border-t border-line pt-1")}>
                <DropdownMenu.Label className="px-3 pb-1 pt-2 text-[11.5px] font-medium text-ink-3">{g.label}</DropdownMenu.Label>
                {g.items.map((e) => {
                  const on = isUnder(pathname, e);
                  return (
                    <DropdownMenu.Item key={e.href} asChild>
                      <Link
                        href={e.href}
                        prefetch
                        aria-current={on ? "page" : undefined}
                        className={cn(
                          "group/item flex h-11 items-center gap-3 rounded-[12px] px-2.5 text-[14px] outline-none transition-colors data-[highlighted]:bg-paper",
                          on ? "font-semibold text-ink" : "text-ink-2 data-[highlighted]:text-ink",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-8 place-items-center rounded-[10px] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-data-[highlighted]/item:scale-110",
                            on ? "bg-primary text-gold-light" : "bg-gold-soft text-gold-ink",
                          )}
                        >
                          <e.icon className="size-4" strokeWidth={1.75} />
                        </span>
                        {e.label}
                        {on ? <span aria-hidden className="ml-auto size-1.5 rounded-full bg-accent" /> : null}
                      </Link>
                    </DropdownMenu.Item>
                  );
                })}
              </DropdownMenu.Group>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </PillNav>
  );
}

/**
 * Four dots in a square. Opening spins the square a quarter turn while each dot
 * stretches into a bar along its diagonal, so the dots fold into an ✕.
 */
function MoreGlyph({ open }: { open: boolean }) {
  const dots = [
    { x: -1, y: -1, r: -45 },
    { x: 1, y: -1, r: 45 },
    { x: -1, y: 1, r: 45 },
    { x: 1, y: 1, r: -45 },
  ];
  return (
    <span
      aria-hidden
      className="relative block size-[22px] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
      style={{ transform: open ? "rotate(90deg)" : "rotate(0deg)" }}
    >
      {dots.map((d, i) => (
        <span
          key={i}
          className="absolute left-1/2 top-1/2 rounded-full bg-current transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{
            width: open ? 2.2 : 5,
            height: open ? 11 : 5,
            transform: open
              ? `translate(-50%, -50%) translate(${d.x * 2.6}px, ${d.y * 2.6}px) rotate(${d.r}deg)`
              : `translate(-50%, -50%) translate(${d.x * 4.5}px, ${d.y * 4.5}px)`,
            transitionDelay: open ? `${i * 25}ms` : `${(3 - i) * 25}ms`,
          }}
        />
      ))}
    </span>
  );
}

/** Phones and tablets: floating bottom bar. "More" swaps the left tabs for the remaining pages, in place. */
export function AdminTabBar(props: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);

  // Tap anywhere else, or press Escape, to go back to the main tabs.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const { primary, directory, owner } = entries(props);
  const rest = [...directory, ...owner];
  const current = primary.find((e) => isUnder(pathname, e));
  const inRest = rest.find((e) => isUnder(pathname, e));
  // While the extra pages show, highlight the one you're on; otherwise "More" stands in for it.
  const activeKey = open ? (inRest?.href ?? null) : current ? current.href : inRest ? "more" : null;

  const toTab = (e: Entry): NotchItem => ({ key: e.href, href: e.href, label: e.short ?? e.label, icon: e.icon, badge: e.count });
  const items: NotchItem[] = [
    ...primary.map(toTab),
    {
      key: "more",
      href: "#",
      label: open ? "Close" : "More",
      icon: CircleEllipsis,
      glyph: <MoreGlyph open={open} />,
      expanded: open,
      onSelect: () => setOpen((v) => !v),
    },
  ];

  return (
    <div ref={navRef} className="lg:hidden">
      <NotchTabBar label="Admin" items={items} altItems={rest.map(toTab)} showAlt={open} activeKey={activeKey} className="" />
    </div>
  );
}
