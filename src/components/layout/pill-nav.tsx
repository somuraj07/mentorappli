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
                "flex h-10 items-center gap-2 rounded-full px-4 transition-colors duration-150 group-focus-visible:ring-2 group-focus-visible:ring-accent/60",
                active ? "bg-accent-soft font-semibold text-accent-strong" : "text-ink-2 group-hover:bg-sunken group-hover:text-ink",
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
