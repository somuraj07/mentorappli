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
 * Desktop section nav: text tabs. The current page is marked with a short
 * underline, not a tile. Colours come from tokens, so it reads inside the ink bar.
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
  return (
    <nav aria-label={label} className={cn("relative flex items-stretch", className)}>
      {items.map((item, i) => {
        const active = i === activeIndex;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className="group relative flex items-center px-1 text-[14px] outline-none"
          >
            <span
              className={cn(
                "flex h-9 items-center gap-2 px-3 transition-colors duration-150 group-focus-visible:ring-2 group-focus-visible:ring-accent/60",
                active ? "font-medium text-ink" : "text-ink-2 group-hover:text-ink",
              )}
            >
              {item.label}
              {item.count ? (
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 py-px text-center text-[11px] font-semibold leading-4 tabular",
                    active ? "bg-accent text-on-accent" : "bg-accent-soft text-accent-strong",
                  )}
                >
                  {item.count > 99 ? "99+" : item.count}
                </span>
              ) : null}
            </span>
            <span
              aria-hidden
              className={cn("absolute inset-x-4 bottom-0 h-0.5 rounded-full", active ? "bg-accent" : "bg-transparent")}
            />
          </Link>
        );
      })}
      {children}
    </nav>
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
