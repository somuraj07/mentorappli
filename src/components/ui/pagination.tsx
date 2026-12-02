import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonStyles } from "./button";
import { cn } from "@/lib/cn";

export function Pagination({
  page,
  pageSize,
  total,
  hrefFor,
  className,
}: {
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
  className?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const disabled = "pointer-events-none opacity-40";

  return (
    <div className={cn("flex items-center justify-between border-t border-line px-5 py-3 text-[13px] text-ink-2", className)}>
      <span className="tabular">
        {from}–{to} of {total}
      </span>
      <div className="flex gap-1">
        <Link
          href={hrefFor(page - 1)}
          aria-disabled={page <= 1}
          className={cn(buttonStyles({ variant: "secondary", size: "sm" }), page <= 1 && disabled)}
        >
          <ChevronLeft /> Prev
        </Link>
        <Link
          href={hrefFor(page + 1)}
          aria-disabled={page >= pages}
          className={cn(buttonStyles({ variant: "secondary", size: "sm" }), page >= pages && disabled)}
        >
          Next <ChevronRight />
        </Link>
      </div>
    </div>
  );
}
