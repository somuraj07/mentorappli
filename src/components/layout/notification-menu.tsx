"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { markNotificationsRead } from "@/modules/notifications/presentation/actions";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface NotificationView {
  id: string;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
}

export function NotificationMenu({
  items,
  unread,
  allHref,
}: {
  items: NotificationView[];
  unread: number;
  allHref: string;
}) {
  const [, startTransition] = useTransition();
  const [optimisticUnread, setOptimisticUnread] = useOptimistic(unread);

  const markAll = () =>
    startTransition(async () => {
      setOptimisticUnread(0);
      await markNotificationsRead({});
    });

  const markOne = (id: string) =>
    startTransition(async () => {
      await markNotificationsRead({ id });
    });

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={optimisticUnread ? `Notifications, ${optimisticUnread} unread` : "Notifications"}
        className="relative grid size-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunken hover:text-ink data-[state=open]:bg-sunken"
      >
        <Bell className="size-[18px]" strokeWidth={1.75} />
        {optimisticUnread > 0 ? (
          <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-4 text-on-accent tabular">
            {optimisticUnread > 9 ? "9+" : optimisticUnread}
          </span>
        ) : null}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface shadow-[var(--shadow-pop)] data-[state=open]:animate-pop-in"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            {optimisticUnread > 0 ? (
              <button onClick={markAll} className="text-[12.5px] font-medium text-ink-2 hover:text-ink">
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-[380px] overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-ink-3">You&apos;re all caught up.</p>
            ) : (
              items.map((n) => (
                <Menu.Item key={n.id} asChild>
                  <Link
                    href={n.href ?? allHref}
                    onClick={() => !n.read && markOne(n.id)}
                    className="flex gap-3 border-b border-line px-4 py-3 outline-none last:border-0 data-[highlighted]:bg-sunken"
                  >
                    <span
                      aria-hidden
                      className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")}
                    />
                    <span className="min-w-0">
                      <span className={cn("block text-[13px]", n.read ? "text-ink-2" : "font-medium text-ink")}>
                        {n.title}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[12.5px] text-ink-2">{n.body}</span>
                      <span className="mt-1 block text-[11.5px] text-ink-3">{formatRelative(new Date(n.createdAt))}</span>
                    </span>
                  </Link>
                </Menu.Item>
              ))
            )}
          </div>

          <Link
            href={allHref}
            className="block border-t border-line px-4 py-2.5 text-center text-[12.5px] font-medium text-ink-2 hover:bg-sunken hover:text-ink"
          >
            View all
          </Link>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
