import Link from "next/link";
import { cn } from "@/lib/cn";

export interface SegmentItem {
  href: string;
  label: string;
  count?: number;
  active: boolean;
}

/** URL-driven tabs. State lives in the query string so views are linkable and back-button friendly. */
export function SegmentedNav({ items, className }: { items: SegmentItem[]; className?: string }) {
  return (
    <nav className={cn("flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-sunken p-1 [scrollbar-width:none]", className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] transition-colors",
            item.active ? "bg-primary font-medium text-on-primary" : "text-ink-2 hover:text-ink",
          )}
        >
          {item.label}
          {item.count !== undefined ? (
            <span className={cn("font-mono text-[12px] tabular", item.active ? "text-on-primary/80" : "text-ink-3")}>
              {item.count}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
