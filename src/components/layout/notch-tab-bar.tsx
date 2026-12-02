"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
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
  /** Draw this instead of the icon (e.g. an animated glyph). */
  glyph?: ReactNode;
  /** For button items that open something: drives aria-expanded and the open style. */
  expanded?: boolean;
}

function Tab({ item, active, onNavigate }: { item: NotchItem; active: boolean; onNavigate?: (key: string) => void }) {
  const Icon = item.icon;
  const cls = cn(
    "flex h-[58px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[20px] text-[12px] transition-[background-color,color,transform] duration-300 ease-[var(--ease-out-soft)] active:scale-[0.94]",
    item.expanded
      ? "bg-primary font-semibold text-on-primary"
      : active
        ? "bg-accent-soft font-semibold text-accent-strong"
        : "font-medium text-ink-2 hover:text-ink",
  );
  const body = (
    <>
      <span className="relative">
        {item.glyph ?? <Icon aria-hidden className="size-[22px]" strokeWidth={active ? 2 : 1.7} />}
        {item.badge ? (
          <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-semibold leading-4 text-white tabular">
            {item.badge > 99 ? "99+" : item.badge}
          </span>
        ) : null}
      </span>
      <span className="max-w-full truncate px-0.5">{item.label}</span>
    </>
  );
  return item.onSelect ? (
    <button
      type="button"
      data-tab-key={item.key}
      onClick={item.onSelect}
      aria-current={active ? "page" : undefined}
      aria-expanded={item.expanded}
      className={cls}
    >
      {body}
    </button>
  ) : (
    <Link href={item.href} prefetch onClick={() => onNavigate?.(item.key)} aria-current={active ? "page" : undefined} className={cls}>
      {body}
    </Link>
  );
}

const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

/**
 * Phone tab bar: a rounded card floating above the bottom edge. The active tab
 * sits in a soft sage pill; the others are plain outline icons.
 *
 * With `altItems`, the last item stays put and the slots to its left hold two
 * sets of tabs. `showAlt` swaps them: the main tabs sink away one by one,
 * starting next to the toggle, and the alternate tabs spring up in their place.
 * (Name kept from the earlier notched version so callers don't change.)
 */
export function NotchTabBar({
  items,
  altItems,
  showAlt = false,
  activeKey,
  label = "Main",
  className = "md:hidden",
}: {
  items: NotchItem[];
  altItems?: NotchItem[];
  showAlt?: boolean;
  activeKey: string | null;
  label?: string;
  className?: string;
}) {
  // Highlight the tapped tab at once; the route catches up a moment later.
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [activeKey]);
  const current = pending ?? activeKey;

  const shell = cn(
    "fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto max-w-lg rounded-[28px] border border-line bg-surface/95 p-2 shadow-[0_18px_40px_-18px_rgb(23_45_28/0.35),0_2px_6px_rgb(23_45_28/0.06)] backdrop-blur-md transition-[box-shadow,border-color] duration-500",
    showAlt && "border-accent/25 shadow-[0_24px_48px_-18px_rgb(23_45_28/0.5),0_2px_6px_rgb(23_45_28/0.08)]",
    className,
  );

  if (!altItems) {
    return (
      <nav aria-label={label} className={shell}>
        <ul className="grid gap-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map((item) => (
            <li key={item.key} className="flex min-w-0">
              <Tab item={item} active={item.key === current} onNavigate={setPending} />
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  const main = items.slice(0, -1);
  const toggle = items[items.length - 1];
  const layer = (set: NotchItem[], visible: boolean, enterFrom: "up" | "down") => (
    <ul
      aria-hidden={!visible}
      inert={!visible}
      className={cn("col-start-1 row-start-1 grid gap-1", !visible && "pointer-events-none")}
      style={{ gridTemplateColumns: `repeat(${set.length}, minmax(0, 1fr))` }}
    >
      {set.map((item, i) => {
        // Nearest the toggle moves first.
        const order = set.length - 1 - i;
        const hidden = enterFrom === "down" ? "translateY(22px) scale(0.6)" : "translateY(-18px) scale(0.6)";
        return (
          <li
            key={item.key}
            className="flex min-w-0"
            style={{
              opacity: visible ? 1 : 0,
              filter: visible ? "none" : "blur(4px)",
              transform: visible ? "none" : hidden,
              transition: `opacity 260ms ease, filter 300ms ease, transform 520ms ${SPRING}`,
              transitionDelay: `${(visible ? 90 : 0) + order * 45}ms`,
            }}
          >
            <Tab item={item} active={item.key === current} onNavigate={setPending} />
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav aria-label={label} className={shell}>
      <div className="grid gap-1" style={{ gridTemplateColumns: `minmax(0, ${main.length}fr) minmax(0, 1fr)` }}>
        <div className="relative grid overflow-hidden rounded-[20px]">
          {layer(main, !showAlt, "up")}
          {layer(altItems, showAlt, "down")}
        </div>
        <div className="flex min-w-0">
          <Tab item={toggle} active={toggle.key === current} />
        </div>
      </div>
    </nav>
  );
}
