import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A label, one figure, and what the figure is measured against. Emphasis turns the figure green. */
export function Stat({
  label,
  value,
  hint,
  icon: Icon,
  emphasis,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  emphasis?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative min-w-0 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface p-4 shadow-[var(--shadow-card)] transition-[border-color,transform] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:border-line-strong sm:p-6",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-[12.5px] leading-snug text-ink-3 sm:text-[13px]">{label}</p>
        {Icon ? (
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-ink sm:size-8">
            <Icon className="size-4" strokeWidth={1.75} />
          </span>
        ) : null}
      </div>
      <p
        className={cn(
          "font-display mt-4 truncate text-[26px] leading-none tabular sm:mt-5 sm:text-[34px] xl:text-[38px]",
          emphasis ? "text-accent-strong" : "text-ink",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-3 text-[12.5px] text-ink-3">{hint}</p> : null}
    </div>
  );
}
