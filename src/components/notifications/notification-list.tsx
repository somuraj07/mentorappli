import { BellOff, ChevronRight } from "lucide-react";
import Link from "next/link";
import { container } from "@/server/container";
import { dateKeyInZone } from "@/core/time/zoned";
import { formatDate, formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { MarkAllReadButton } from "./mark-all-read-button";
import { NotificationIcon } from "./notification-icon";

const DAY_MS = 86_400_000;

/** Full notifications page body, shared by both portals: All / Unread, grouped by day. */
export async function NotificationList({
  userId,
  timeZone = "Asia/Kolkata",
  filter = "all",
  basePath = "/notifications",
}: {
  userId: string;
  serif?: boolean;
  timeZone?: string;
  filter?: "all" | "unread";
  basePath?: string;
}) {
  const { repo } = container().notifications;
  const [all, unread] = await Promise.all([repo.listForUser(userId, 100), repo.unreadCount(userId)]);
  const items = filter === "unread" ? all.filter((n) => !n.readAt) : all;

  const today = dateKeyInZone(new Date(), timeZone);
  const yesterday = dateKeyInZone(new Date(Date.now() - DAY_MS), timeZone);
  const groups = new Map<string, typeof items>();
  for (const n of items) {
    const key = dateKeyInZone(n.createdAt, timeZone);
    const label = key === today ? "Today" : key === yesterday ? "Yesterday" : formatDate(n.createdAt, timeZone);
    groups.set(label, [...(groups.get(label) ?? []), n]);
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 sm:gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-gold-ink">
            <span aria-hidden className="h-px w-6 bg-gold" /> Updates
          </span>
          <h1 className="mt-1 font-display text-[28px] font-medium leading-tight sm:text-[36px]">Notifications</h1>
          <p className="mt-0.5 text-[13.5px] text-ink-2">{unread ? `${unread} unread` : "You're all caught up."}</p>
        </div>
        {unread ? <MarkAllReadButton /> : null}
      </header>

      <nav aria-label="Filter" className="grid w-full max-w-[260px] grid-cols-2 gap-1 rounded-[14px] bg-sunken p-1">
        {(
          [
            { key: "all", label: "All", count: all.length },
            { key: "unread", label: "Unread", count: unread },
          ] as const
        ).map((t) => {
          const on = filter === t.key;
          return (
            <Link
              key={t.key}
              href={t.key === "all" ? basePath : `${basePath}?filter=unread`}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-[11px] text-[13px] font-semibold transition-all",
                on ? "bg-surface text-accent-deep shadow-[0_2px_8px_-2px_rgb(23_45_28/0.25)]" : "text-ink-2 hover:text-ink",
              )}
            >
              {t.label}
              <span className={cn("rounded-full px-1.5 text-[11px] tabular", on ? "bg-gold-soft text-gold-ink" : "bg-surface/70 text-ink-3")}>{t.count}</span>
            </Link>
          );
        })}
      </nav>

      {items.length === 0 ? (
        <div className="flex flex-col items-center rounded-[22px] border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-gold-soft text-gold-ink">
            <BellOff className="size-6" />
          </span>
          <p className="mt-3 font-display text-[19px] font-medium">{filter === "unread" ? "Nothing unread" : "No notifications yet"}</p>
          <p className="mt-1 max-w-xs text-[13px] text-ink-3">Confirmations, reminders and payment updates for your sessions will show up here.</p>
        </div>
      ) : (
        [...groups.entries()].map(([label, list]) => (
          <section key={label}>
            <h2 className="mb-1.5 px-1 text-[12px] font-semibold text-ink-3">{label}</h2>
            <ul className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-[var(--shadow-card)]">
              {list.map((n) => {
                const body = (
                  <div className={cn("flex gap-3 px-3.5 py-3 sm:px-4", !n.readAt && "bg-accent-soft/35")}>
                    <NotificationIcon title={n.title} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className={cn("text-[14px] leading-snug", n.readAt ? "text-ink-2" : "font-semibold text-ink")}>{n.title}</p>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <time className="text-[11.5px] text-ink-3" dateTime={n.createdAt.toISOString()}>
                            {formatRelative(n.createdAt)}
                          </time>
                          {!n.readAt ? <span aria-label="Unread" className="size-2 rounded-full bg-danger" /> : null}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[13px] leading-snug text-ink-2">{n.body}</p>
                    </div>
                    {n.href ? <ChevronRight className="mt-2.5 size-4 shrink-0 text-ink-3" /> : null}
                  </div>
                );
                return (
                  <li key={n.id} className="border-b border-line last:border-0">
                    {n.href ? (
                      <Link href={n.href} className="block transition-colors hover:bg-sunken/60">
                        {body}
                      </Link>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
