import { ChevronRight, IndianRupee, LockKeyhole, RotateCcw, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Title on the left, "See all" on the right. */
export function SectionHeading({ title, href, linkLabel = "See all", className }: { title: string; href?: string; linkLabel?: string; className?: string }) {
  return (
    <div className={cn("mb-4 flex items-center justify-between gap-4", className)}>
      <h2 className="text-[19px] tracking-[-0.01em]">{title}</h2>
      {href ? (
        <Link href={href} className="inline-flex items-center gap-0.5 text-[14px] text-ink-2 transition-colors hover:text-accent-strong">
          {linkLabel} <ChevronRight className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

/**
 * Deep green banner: eyebrow, headline, two short facts, two actions, and an image
 * on the right that bleeds to the edge.
 */
export function GreenBanner({
  eyebrow,
  title,
  facts,
  actions,
  image,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  facts?: { icon: LucideIcon; text: string }[];
  actions?: ReactNode;
  image?: string | null;
  className?: string;
}) {
  return (
    <section className={cn("bg-banner relative overflow-hidden rounded-[22px] text-white shadow-[var(--shadow-pop)]", className)}>
      {image ? (
        <div className="absolute inset-y-0 right-0 w-[42%] sm:w-[40%]">
          {/* eslint-disable-next-line @next/next/no-img-element -- remote avatars from arbitrary hosts */}
          <img src={image} alt="" decoding="async" fetchPriority="high" className="size-full object-cover object-top" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2f7d4f] via-[#2f7d4f]/40 to-transparent" />
        </div>
      ) : null}
      <div className={cn("relative p-6 sm:p-8", image && "pr-[38%] sm:pr-[40%]")}>
        {eyebrow ? <p className="text-[15px] text-white/85 sm:text-[17px]">{eyebrow}</p> : null}
        <p className="mt-1 font-heading text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[34px]">{title}</p>
        {facts?.length ? (
          <ul className="mt-4 flex flex-col gap-2">
            {facts.map((f) => (
              <li key={f.text} className="flex items-center gap-2 text-[13px] text-white/90 sm:text-[14px]">
                <f.icon className="size-4 shrink-0" /> {f.text}
              </li>
            ))}
          </ul>
        ) : null}
        {actions ? <div className="mt-6 flex flex-wrap gap-2.5">{actions}</div> : null}
      </div>
    </section>
  );
}

export const bannerPrimary =
  "inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-accent-strong transition-colors hover:bg-white/90 [&_svg]:size-4";
export const bannerSecondary =
  "inline-flex h-11 items-center gap-2 rounded-full border border-white/60 px-5 text-[14px] font-medium text-white transition-colors hover:bg-white/10 [&_svg]:size-4";

const TRUST: { icon: LucideIcon; label: string }[] = [
  { icon: ShieldCheck, label: "Every request read by a person" },
  { icon: IndianRupee, label: "Per-minute pricing up front" },
  { icon: LockKeyhole, label: "Private, one-to-one" },
  { icon: RotateCcw, label: "Refund if declined" },
];

/** Four promises the product actually keeps, in one grey strip. */
export function TrustStrip({ className }: { className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-y-4 rounded-[18px] bg-sunken px-2 py-5 sm:grid-cols-4 sm:divide-x sm:divide-line", className)}>
      {TRUST.map((t) => (
        <li key={t.label} className="flex flex-col items-center gap-2 px-3 text-center">
          <t.icon className="size-7 text-ink-2" strokeWidth={1.5} />
          <span className="text-[12px] leading-snug text-ink-2 sm:text-[13px]">{t.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** The sage "care reminder" strip: icon tile, title and line, and a dark pill action. */
export function ReminderStrip({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: { href: string; label: string; external?: boolean };
}) {
  const btn =
    "inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-primary px-3.5 text-[12.5px] font-semibold text-on-primary shadow-[0_6px_14px_-6px_rgb(23_58_32/0.6)] transition-colors hover:bg-accent-deep sm:h-11 sm:gap-1.5 sm:px-5 sm:text-[14px] [&_svg]:size-4";
  return (
    <div className="flex items-center gap-3 rounded-[20px] border border-gold/30 bg-[linear-gradient(100deg,#f2e9d6_0%,#e9ede1_60%)] p-3 shadow-[inset_0_1px_0_white] sm:gap-4 sm:p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/40 bg-[#fbfaf6] text-gold-ink sm:size-12">
        <Icon className="size-5 sm:size-6" strokeWidth={1.7} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-[16px] font-medium leading-snug sm:text-[19px]">{title}</p>
        {text ? <p className="mt-0.5 text-[12.5px] leading-snug text-ink-2 sm:text-[14px]">{text}</p> : null}
      </div>
      {action ? (
        action.external ? (
          <a href={action.href} target="_blank" rel="noreferrer" className={btn}>
            {action.label} <ChevronRight />
          </a>
        ) : (
          <Link href={action.href} className={btn}>
            {action.label} <ChevronRight />
          </Link>
        )
      ) : null}
    </div>
  );
}
