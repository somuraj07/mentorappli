"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export interface NotchItem {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Small count on the icon (e.g. pending requests). */
  badge?: number;
  /** Render as a button instead of a link (e.g. a "More" sheet). */
  onSelect?: () => void;
}

/**
 * Phone tab bar: a white bar pinned to the bottom edge. The active tab sits in a
 * soft green pill with its icon filled green; the others are grey outlines.
 * (Name kept from the earlier notched version so callers don't change.)
 */
export function NotchTabBar({
  items,
  activeKey,
  label = "Main",
  className = "md:hidden",
}: {
  items: NotchItem[];
  activeKey: string | null;
  label?: string;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_-16px_rgb(23_33_27/0.25)] backdrop-blur-md",
        className,
      )}
    >
      <ul className="mx-auto grid max-w-lg gap-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const active = item.key === activeKey;
          const Icon = item.icon;
          const cls = cn(
            "flex h-14 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[16px] text-[11px] transition-colors",
            active ? "bg-accent-soft font-semibold text-accent-strong" : "text-ink-3 hover:text-ink-2",
          );
          const body = (
            <>
              <span className="relative">
                <Icon
                  aria-hidden
                  className="size-[22px]"
                  strokeWidth={active ? 2 : 1.6}
                  fill={active ? "currentColor" : "none"}
                  fillOpacity={active ? 0.18 : 0}
                />
                {item.badge ? (
                  <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-semibold leading-4 text-white tabular">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : null}
              </span>
              <span className="max-w-full truncate px-0.5">{item.label}</span>
            </>
          );
          return (
            <li key={item.key} className="flex min-w-0">
              {item.onSelect ? (
                <button type="button" onClick={item.onSelect} aria-current={active ? "page" : undefined} className={cls}>
                  {body}
                </button>
              ) : (
                <Link href={item.href} aria-current={active ? "page" : undefined} className={cls}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
