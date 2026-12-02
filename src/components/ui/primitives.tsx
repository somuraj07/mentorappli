import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-[var(--radius-lg)] border border-line bg-surface shadow-[var(--shadow-card)]", className)}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 border-b border-line px-5 py-4", className)}>
      <div className="min-w-0">
        <h2 className="text-[17px] tracking-[-0.01em]">{title}</h2>
        {description ? <p className="mt-1 text-[13px] text-ink-3">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

const tones = {
  neutral: "bg-sunken text-ink-2",
  accent: "bg-accent-soft text-accent-strong",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
} as const;

export type Tone = keyof typeof tones;

export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-[6px] px-2 text-[12px] font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Dot({ tone = "neutral" }: { tone?: Tone }) {
  const colour: Record<Tone, string> = {
    neutral: "bg-ink-3",
    accent: "bg-accent",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    info: "bg-info",
  };
  return <span aria-hidden className={cn("size-1.5 rounded-full", colour[tone])} />;
}

export function Avatar({
  name,
  src,
  size = 36,
  className,
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) };
  if (src) {
    // Lists of avatars run far below the fold: let the browser fetch them as they near the viewport.
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote avatars from arbitrary hosts
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        style={style}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={style}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent-strong",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  serif,
  icon: Icon,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
  serif?: boolean;
  /** Shows an icon tile and switches the title to the display serif. */
  icon?: LucideIcon;
}) {
  if (Icon) {
    return (
      <header className="flex animate-rise flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className={cn("flex min-w-0 gap-4", eyebrow || description ? "items-start" : "items-center")}>
          <span className="bg-banner gold-edge grid size-11 shrink-0 place-items-center rounded-[14px] text-gold-light shadow-[var(--shadow-pop)] sm:size-12 sm:rounded-[16px]">
            <Icon className="size-5" strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            {eyebrow ? (
              <p className="mb-1.5 flex items-center gap-2 text-[12.5px] text-gold-ink">
                <span aria-hidden className="h-px w-5 bg-gold" />
                {eyebrow}
              </p>
            ) : null}
            <h1 className="font-display text-[30px] leading-none text-ink sm:text-[38px]">{title}</h1>
            {description ? <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ink-2">{description}</p> : null}
          </div>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
    );
  }
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? <div className="mb-2 text-[13px] text-ink-3">{eyebrow}</div> : null}
        <h1
          className={cn(
            "tracking-[-0.02em]",
            serif ? "text-[28px] leading-[1.1] sm:text-[36px]" : "text-[24px] leading-[1.15] sm:text-[28px]",
          )}
        >
          {title}
        </h1>
        {description ? <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ink-2">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div className={cn("flex animate-rise flex-col items-center px-6 py-14 text-center", className)}>
      <div aria-hidden className="relative mb-5 grid size-14 animate-float place-items-center rounded-[18px] bg-accent-soft text-accent-strong">
        <span className="absolute -inset-2 rounded-[22px] border border-dashed border-gold/40" />
        {Icon ? <Icon className="size-6" strokeWidth={1.6} /> : <span className="size-2 rounded-full bg-accent" />}
      </div>
      <p className="text-[15px] font-medium">{title}</p>
      {description ? <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-2">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: Exclude<Tone, "neutral" | "accent">;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const bar: Record<string, string> = {
    info: "border-l-info bg-info-soft/60",
    success: "border-l-success bg-success-soft/60",
    warning: "border-l-warning bg-warning-soft/70",
    danger: "border-l-danger bg-danger-soft/60",
  };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("rounded-[var(--radius-md)] border-l-[3px] px-4 py-3 text-[13px]", bar[tone], className)}>
      {title ? <p className="font-medium text-ink">{title}</p> : null}
      {children ? <div className={cn("text-ink-2", title && "mt-0.5")}>{children}</div> : null}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line bg-sunken px-1.5 font-mono text-[11px] text-ink-2">{children}</kbd>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div
      className={cn(
        "animate-shimmer rounded-[var(--radius-md)] bg-sunken bg-[linear-gradient(100deg,transparent_30%,rgb(255_255_255/0.55)_50%,transparent_70%)] bg-[length:200%_100%]",
        className,
      )}
    />;
}

/** Definition list row used in detail panels. */
export function Detail({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-3 py-2.5 text-sm sm:grid-cols-[120px_1fr]">
      <dt className="text-ink-3">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}

/** Card title with a small gold icon disc. Pass as CardHeader's title. */
export function IconTitle({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-ink">
        <Icon className="size-4" strokeWidth={1.75} />
      </span>
      {children}
    </span>
  );
}
