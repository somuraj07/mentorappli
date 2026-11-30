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
 * Phone tab bar: a rounded card floating above the bottom edge. The active tab
 * sits in a soft sage pill; the others are plain outline icons.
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
        "fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto max-w-lg rounded-[28px] border border-line bg-surface/95 p-2 shadow-[0_18px_40px_-18px_rgb(23_45_28/0.35),0_2px_6px_rgb(23_45_28/0.06)] backdrop-blur-md",
        className,
      )}
    >
      <ul className="grid gap-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const active = item.key === activeKey;
          const Icon = item.icon;
          const cls = cn(
            "flex h-[58px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[20px] text-[12px] transition-colors duration-200",
            active ? "bg-accent-soft font-semibold text-accent-strong" : "font-medium text-ink-2 hover:text-ink",
          );
          const body = (
            <>
              <span className="relative">
                <Icon
                  aria-hidden
                  className="size-[22px]"
                  strokeWidth={active ? 2 : 1.7}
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
