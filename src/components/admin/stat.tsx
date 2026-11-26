import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A label, one figure, and what the figure is measured against. Emphasis turns the figure copper. */
export function Stat({
  label,
  value,
  hint,
  emphasis,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  emphasis?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 rounded-[var(--radius-lg)] border border-line bg-surface p-5 shadow-[var(--shadow-card)]", className)}>
      <p className="text-[13px] text-ink-3">{label}</p>
      <p
        className={cn(
          "mt-3 truncate font-heading text-[28px] font-semibold leading-none tracking-[-0.02em] tabular",
          emphasis ? "text-accent-strong" : "text-ink",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-3 text-[13px] text-ink-3">{hint}</p> : null}
    </div>
  );
}
