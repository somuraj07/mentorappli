"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export interface PillNavItem {
  href: string;
  label: string;
  count?: number;
  icon?: LucideIcon;
}

/**
 * Desktop section nav: text tabs. The current page sits in a soft sage pill.
 */
export function PillNav({
  items,
  activeIndex,
  label = "Main",
  className,
  children,
}: {
  items: PillNavItem[];
  activeIndex: number;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  // Move the highlight the moment a tab is tapped, not when the new page lands.
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => setPending(null), [activeIndex]);
  const current = pending ?? activeIndex;

  return (
    <nav
      aria-label={label}
      className={cn(
        "relative flex items-center gap-0.5 self-center rounded-full border border-line bg-sunken/60 p-1 shadow-[inset_0_1px_2px_rgb(35_50_30/0.05)]",
        className,
      )}
    >
      {items.map((item, i) => (
        <Link
          key={item.href}
          href={item.href}
          prefetch
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) setPending(i);
          }}
          aria-current={i === activeIndex ? "page" : undefined}
          className={pillClass(i === current)}
        >
          {item.icon ? (
            <item.icon
              className={cn(
                "hidden size-4 shrink-0 transition-[transform,color] duration-300 ease-[var(--ease-out-soft)] group-hover:-translate-y-px xl:block",
                i === current ? "text-accent" : "text-ink-3 group-hover:text-ink-2",
              )}
              strokeWidth={i === current ? 2 : 1.75}
            />
          ) : null}
          {item.label}
          {item.count ? (
            <span
              className={cn(
                "min-w-5 rounded-full px-1.5 py-px text-center text-[11px] font-semibold leading-4 tabular transition-colors",
                i === current ? "bg-primary text-on-primary" : "bg-accent-soft text-accent-strong",
              )}
            >
              {item.count > 99 ? "99+" : item.count}
            </span>
          ) : null}
        </Link>
      ))}
      {children}
    </nav>
  );
}

/** One segment of the nav track. Exported so extra controls (a "More" trigger) match. */
export function pillClass(active: boolean) {
  return cn(
    "group flex h-9 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[13.5px] outline-none transition-[background-color,color,box-shadow,transform] duration-300 ease-[var(--ease-out-soft)] focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97]",
    active
      ? "bg-surface font-semibold text-ink shadow-[0_1px_2px_rgb(35_50_30/0.08),0_4px_12px_-4px_rgb(35_50_30/0.18)]"
      : "font-medium text-ink-2 hover:bg-surface/60 hover:text-ink",
  );
}

/** Which section id is in the middle of the viewport. Used for in-page (#hash) navs. */
export function useScrollSpy(ids: readonly string[]) {
  const [current, setCurrent] = useState<string | null>(ids[0] ?? null);
  const key = ids.join("|");

  useEffect(() => {
    const sections = key
      .split("|")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (!sections.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [key]);

  return current;
}
