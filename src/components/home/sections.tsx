import { ChevronRight, IndianRupee, LayoutGrid, LockKeyhole, RotateCcw, Search, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryIcon } from "@/components/consultants/category-icon";
import { cn } from "@/lib/cn";

/** Search box that filters the mentor directory by name, headline or topic. */
export function MentorSearch({ action = "/consultants", defaultValue, className }: { action?: string; defaultValue?: string; className?: string }) {
  return (
    <form action={action} role="search" className={cn("relative", className)}>
      <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink-3" />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="Search for a mentor or topic"
        aria-label="Search mentors"
        className="h-12 w-full rounded-[14px] border border-line bg-sunken pl-11 pr-4 text-[14px] text-ink placeholder:text-ink-3 transition-colors focus:border-accent focus:bg-surface focus:outline-none focus:ring-3 focus:ring-accent/15"
      />
    </form>
  );
}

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

/** Grey tiles with a green icon over a short label. The last tile can be "More topics". */
export function TopicGrid({
  topics,
  hrefFor,
  moreHref,
  className,
}: {
  topics: readonly string[];
  hrefFor: (topic: string) => string;
  moreHref?: string;
  className?: string;
}) {
  return (
    <ul className={cn("grid grid-cols-4 gap-2.5 sm:gap-3 lg:grid-cols-8", className)}>
      {topics.map((t) => (
        <li key={t}>
          <Link href={hrefFor(t)} className={tile}>
            <CategoryIcon category={t} className="size-7 text-accent" />
            <span className="line-clamp-2 text-center text-[12px] leading-tight text-ink sm:text-[13px]">{t}</span>
          </Link>
        </li>
      ))}
      {moreHref ? (
        <li>
          <Link href={moreHref} className={tile}>
            <LayoutGrid className="size-7 text-accent" strokeWidth={1.6} />
            <span className="text-center text-[12px] leading-tight text-ink sm:text-[13px]">More topics</span>
          </Link>
        </li>
      ) : null}
    </ul>
  );
}

const tile =
  "flex aspect-square h-full flex-col items-center justify-center gap-2 rounded-[16px] bg-sunken p-2 transition-colors hover:bg-accent-soft sm:aspect-auto sm:min-h-[112px] sm:p-3";

/** Horizontal scroll row on phones, grid from tablet up. */
export function CardRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3 xl:grid-cols-4 [&>*]:w-[78%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-auto",
        className,
      )}
    >
      {children}
    </div>
  );
}

const TRUST: { icon: LucideIcon; label: string }[] = [
  { icon: ShieldCheck, label: "Mentors onboarded by our team" },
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
