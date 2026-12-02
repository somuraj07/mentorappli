import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export interface SegmentItem {
  href: string;
  label: string;
  count?: number;
  active: boolean;
  icon?: LucideIcon;
}

/** Phone grid: 2 columns for 2 or 4 filters (a tidy square), 3 otherwise. */
function phoneCols(n: number) {
  return n <= 2 || n === 4 ? "grid-cols-2" : "grid-cols-3";
}

/**
 * URL-driven tabs. State lives in the query string so views are linkable and back-button friendly.
 *
 * Phones get a grid of small tiles (icon, count, label) so every filter and its
 * total is visible at once; wider screens get a single segmented pill row.
 */
export function SegmentedNav({ items, className, label = "Filter" }: { items: SegmentItem[]; className?: string; label?: string }) {
  return (
    <>
      <nav aria-label={label} className={cn("grid animate-rise gap-2 sm:hidden", phoneCols(items.length), className)}>
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "relative isolate flex min-h-[68px] flex-col justify-between overflow-hidden rounded-[16px] border p-2.5 transition-[transform,background-color,border-color] duration-200 active:scale-[0.97]",
              item.active
                ? "bg-banner gold-edge border-transparent text-white shadow-[0_12px_24px_-14px_rgb(15_40_20/0.8)]"
                : "border-line bg-surface text-ink-2",
            )}
          >
            {item.active ? <span aria-hidden className="absolute -right-6 -top-6 -z-10 size-16 rounded-full border border-white/10" /> : null}
            <span className="flex items-start justify-between gap-1">
              {item.icon ? (
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-[9px]",
                    item.active ? "bg-white/12 text-gold-light" : "bg-accent-soft text-accent-strong",
                  )}
                >
                  <item.icon className="size-[15px]" strokeWidth={1.9} />
                </span>
              ) : (
                <span />
              )}
              {item.count !== undefined ? (
                <span className={cn("font-display text-[20px] font-medium leading-none tabular", item.active ? "text-white" : "text-ink")}>
                  {item.count}
                </span>
              ) : null}
            </span>
            <span className={cn("mt-2 truncate text-[12px] font-semibold leading-tight", item.active ? "text-white/90" : "text-ink-2")}>{item.label}</span>
          </Link>
        ))}
      </nav>

      <nav
        aria-label={label}
        className={cn(
          "hidden w-fit max-w-full animate-rise gap-1 overflow-x-auto rounded-full border border-line bg-surface/70 p-1 shadow-[var(--shadow-card)] backdrop-blur [scrollbar-width:none] sm:flex",
          className,
        )}
      >
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] transition-all duration-300 ease-[var(--ease-out-soft)] active:scale-[0.97] [&_svg]:size-4",
              item.active
                ? "bg-primary font-medium text-on-primary shadow-[0_6px_16px_-8px_rgb(23_58_32/0.7)]"
                : "text-ink-2 hover:bg-sunken hover:text-ink",
            )}
          >
            {item.icon ? <item.icon strokeWidth={1.75} /> : null}
            {item.label}
            {item.count !== undefined ? (
              <span className={cn("rounded-full px-1.5 text-[11.5px] font-medium tabular transition-colors", item.active ? "bg-white/15 text-on-primary" : "bg-sunken text-ink-3")}>
                {item.count}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
    </>
  );
}
