"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { Bell, BellOff, CheckCheck, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useTransition, type ElementType } from "react";
import { markNotificationsRead } from "@/modules/notifications/presentation/actions";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { NotificationIcon } from "@/components/notifications/notification-icon";
import { SheetClose, SideSheet } from "./side-sheet";
import { useIsMobile } from "./use-media-query";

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
  const mobile = useIsMobile();

  const markAll = () =>
    startTransition(async () => {
      setOptimisticUnread(0);
      await markNotificationsRead({});
    });

  const markOne = (id: string) =>
    startTransition(async () => {
      await markNotificationsRead({ id });
    });

  const trigger = (
    <button
      type="button"
      aria-label={optimisticUnread ? `Notifications, ${optimisticUnread} unread` : "Notifications"}
      className="relative grid size-10 place-items-center rounded-full border border-transparent text-ink-2 transition-colors hover:border-line hover:bg-surface hover:text-ink data-[state=open]:border-gold/40 data-[state=open]:bg-surface"
    >
      <Bell className="size-[19px]" strokeWidth={1.8} />
      {optimisticUnread > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-paper tabular">
          {optimisticUnread > 9 ? "9+" : optimisticUnread}
        </span>
      ) : null}
    </button>
  );

  const panel = (Item: ElementType, sheet: boolean) => (
    <>
      <div
        className={cn(
          "flex items-center justify-between gap-3 border-b border-line px-4 py-3.5",
          sheet && "bg-banner relative isolate overflow-hidden border-0 pb-5 pr-14 pt-[max(20px,env(safe-area-inset-top))] text-white",
        )}
      >
        {sheet ? <span aria-hidden className="grain absolute inset-0 -z-10" /> : null}
        <div className="flex min-w-0 items-center gap-2">
          <p className={cn("font-display font-medium", sheet ? "text-[22px]" : "text-[18px]")}>Notifications</p>
          {optimisticUnread > 0 ? (
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold tabular", sheet ? "bg-white/15 text-white" : "bg-danger-soft text-danger")}>
              {optimisticUnread} new
            </span>
          ) : null}
        </div>
        {optimisticUnread > 0 && !sheet ? (
          <button onClick={markAll} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12.5px] font-semibold text-accent-strong hover:bg-accent-soft">
            <CheckCheck className="size-3.5" /> Mark all read
          </button>
        ) : null}
      </div>
      {sheet && optimisticUnread > 0 ? (
        <button
          onClick={markAll}
          className="mx-3 mt-3 inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-line text-[13px] font-semibold text-accent-strong hover:bg-accent-soft"
        >
          <CheckCheck className="size-4" /> Mark all as read
        </button>
      ) : null}

      <div className={cn("overflow-y-auto p-1.5", sheet ? "flex-1 p-2" : "max-h-[min(420px,60vh)]")}>
        {items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-gold-soft text-gold-ink">
              <BellOff className="size-6" />
            </span>
            <p className="mt-3 font-display text-[17px] font-medium">You&apos;re all caught up</p>
            <p className="mt-1 text-[13px] text-ink-3">Updates about your sessions will appear here.</p>
          </div>
        ) : (
          items.map((n) => (
            <Item key={n.id} asChild>
              <Link
                href={n.href ?? allHref}
                onClick={() => !n.read && markOne(n.id)}
                className={cn(
                  "relative flex gap-3 rounded-[14px] p-2.5 outline-none transition-colors hover:bg-sunken data-[highlighted]:bg-sunken",
                  !n.read && "bg-accent-soft/40",
                )}
              >
                <NotificationIcon title={n.title} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className={cn("text-[13.5px] leading-snug", n.read ? "text-ink-2" : "font-semibold text-ink")}>{n.title}</span>
                    {!n.read ? <span aria-label="Unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-danger" /> : null}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-ink-2">{n.body}</span>
                  <span className="mt-1 block text-[11.5px] text-ink-3">{formatRelative(new Date(n.createdAt))}</span>
                </span>
              </Link>
            </Item>
          ))
        )}
      </div>

      <Item asChild>
        <Link
          href={allHref}
          className={cn(
            "flex items-center justify-center gap-1 border-t border-line px-4 py-3 text-[13px] font-semibold text-accent-strong outline-none hover:bg-sunken data-[highlighted]:bg-sunken",
            sheet && "pb-[max(14px,env(safe-area-inset-bottom))]",
          )}
        >
          View all notifications <ChevronRight className="size-4" />
        </Link>
      </Item>
    </>
  );

  if (mobile) {
    return (
      <SideSheet title="Notifications" trigger={trigger}>
        {panel(SheetClose as ElementType, true)}
      </SideSheet>
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 w-[380px] overflow-hidden rounded-[22px] border border-line bg-surface shadow-[0_24px_60px_-20px_rgb(15_40_20/0.45)] data-[state=open]:animate-pop-in"
        >
          {panel(Menu.Item as ElementType, false)}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
