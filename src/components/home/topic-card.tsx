"use client";

import { ChevronLeft, ChevronRight, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CategoryIcon, GROUP_BANNER, GROUP_INK, GROUP_LABEL, topicGroup, topicTagline } from "./category-icon";
import type { TopicCardItem } from "./topic-card-items";

/** Rupees without trailing ".00" for whole amounts: ₹33 rather than ₹33.00. */
function rate(paise: number) {
  return formatMoney(paise).replace(/\.00$/, "");
}

export interface TopicCardOffer {
  chatRate: number;
  callRate: number;
  /** Bookings open right now. */
  isActive: boolean;
}

/**
 * Topic card: the mentor-card layout in the botanical style. A coloured banner per
 * topic group (with rings, a dot grid and a large faint icon), a round icon badge
 * over its lower edge, the topic and one line on what it covers, an availability
 * tag, then two big labelled buttons that carry their own price, so the choice
 * reads at a glance: Chat ₹x/min or Call ₹y/min. Two fit side by side on phones.
 */
export function TopicCard({ item, offer, className }: { item: TopicCardItem; offer: TopicCardOffer; className?: string }) {
  const { topic } = item;
  const group = topicGroup(topic);

  return (
    <article
      className={cn(
        "group relative flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-line bg-surface shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:shadow-[var(--shadow-pop)]",
        className,
      )}
    >
      {/* Banner */}
      <div className={cn("relative isolate h-[78px] overflow-hidden text-white sm:h-[112px]", GROUP_BANNER[group])}>
        <div aria-hidden className="grain absolute inset-0" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgb(232_211_166/0.7),transparent)]" />
        <div aria-hidden className="absolute -right-10 -top-16 size-40 rounded-full border border-white/15 sm:size-56" />
        <div aria-hidden className="absolute -right-2 -top-8 size-24 rounded-full border border-white/15 sm:size-36" />
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.14)_1px,transparent_1.2px)] bg-[size:12px_12px] [mask-image:linear-gradient(110deg,transparent_30%,black)]"
        />
        <CategoryIcon
          category={topic}
          className="absolute -bottom-5 right-1 size-[74px] rotate-[-10deg] text-white/20 transition-transform duration-500 group-hover:rotate-0 group-hover:scale-110 sm:-bottom-7 sm:right-2 sm:size-[112px]"
        />
        <span className="absolute left-2.5 top-2.5 inline-flex max-w-[70%] items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10.5px] font-semibold text-ink shadow-sm sm:left-3.5 sm:top-3.5 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[12px]">
          <CategoryIcon category={topic} className={cn("size-3 shrink-0 sm:size-3.5", GROUP_INK[group])} />
          <span className="truncate">{GROUP_LABEL[group]}</span>
        </span>
      </div>

      {/* Icon badge over the banner edge */}
      <div className="relative -mt-7 px-3 sm:-mt-10 sm:px-4">
        <div className={cn("grid size-14 place-items-center rounded-full ring-4 ring-surface shadow-[0_0_0_5px_rgb(195_161_101/0.45),0_14px_24px_-10px_rgb(23_45_28/0.5)] sm:size-[76px]", GROUP_SOFT[group])}>
          <CategoryIcon category={topic} className={cn("size-7 transition-transform duration-500 group-hover:scale-110 sm:size-9", GROUP_INK[group])} />
        </div>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-2 sm:px-4 sm:pb-4 sm:pt-3">
        <h3 className="line-clamp-2 font-display text-[16.5px] font-medium leading-snug sm:text-[20px]">
          <Link href={item.href} className="after:absolute after:inset-0">
            {topic}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-ink-2 sm:text-[13.5px]">{topicTagline(topic)}</p>

        {offer.isActive ? (
          <p className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-[10.5px] font-semibold text-accent-strong sm:mt-3 sm:py-1 sm:text-[12px]">
            <span aria-hidden className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
              <span className="relative size-1.5 rounded-full bg-accent" />
            </span>
            Accepting sessions
          </p>
        ) : (
          <p className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-sunken px-2.5 py-0.5 text-[10.5px] font-semibold text-ink-2 sm:mt-3 sm:py-1 sm:text-[12px]">
            <span aria-hidden className="size-1.5 rounded-full bg-ink-3" /> Bookings paused
          </p>
        )}

        <div aria-hidden className="min-h-3 flex-1 sm:min-h-4" />

        {/* Two clear choices, each with its price */}
        <div className="relative z-10 grid grid-cols-2 gap-1.5 sm:gap-2">
          <Link
            href={item.chatHref}
            aria-label={`Chat about ${topic}, ${rate(offer.chatRate)} per minute`}
            className="flex min-w-0 flex-col items-center justify-center rounded-[14px] bg-[linear-gradient(160deg,#2a5a33,#12301b)] px-1 py-2 text-on-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_10px_18px_-8px_rgb(15_40_20/0.75)] transition-[filter,transform] hover:brightness-110 active:scale-[0.97] sm:rounded-[16px] sm:py-2.5"
          >
            <span className="flex items-center gap-1 text-[13px] font-semibold sm:gap-1.5 sm:text-[14.5px]">
              <MessageSquare className="size-3.5 sm:size-4" /> Chat
            </span>
            <span className="mt-0.5 max-w-full truncate text-[10.5px] text-gold-light tabular sm:text-[12px]">{rate(offer.chatRate)}/min</span>
          </Link>
          <Link
            href={item.callHref}
            aria-label={`Call about ${topic}, ${rate(offer.callRate)} per minute`}
            className="flex min-w-0 flex-col items-center justify-center rounded-[14px] border border-gold/50 bg-surface px-1 py-2 text-accent-strong transition-[background-color,transform] hover:bg-gold-soft active:scale-[0.97] sm:rounded-[16px] sm:py-2.5"
          >
            <span className="flex items-center gap-1 text-[13px] font-semibold sm:gap-1.5 sm:text-[14.5px]">
              <Phone className="size-3.5 sm:size-4" /> Call
            </span>
            <span className="mt-0.5 max-w-full truncate text-[10.5px] text-gold-ink tabular sm:text-[12px]">{rate(offer.callRate)}/min</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

const GROUP_SOFT = { work: "bg-[#e4eed6]", public: "bg-[#dce8ee]", personal: "bg-[#f3e4cf]" } as const;

/** Topic cards, a page at a time. Two columns on phones, up to four on wide screens. */
export function TopicCards({
  items,
  offer,
  pageSize = 8,
  className,
}: {
  items: TopicCardItem[];
  offer: TopicCardOffer;
  pageSize?: number;
  className?: string;
}) {
  const [page, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const from = (page - 1) * pageSize;
  const shown = items.slice(from, from + pageSize);

  const go = (next: number) => {
    setPage(Math.min(pages, Math.max(1, next)));
    // Bring the first row back into view if the reader had scrolled past it.
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pager = "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-full border px-2.5 text-[13px] font-medium transition-colors";

  return (
    <div ref={top} className={cn("scroll-mt-24", className)}>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
        {shown.map((item) => (
          <TopicCard key={item.topic} item={item} offer={offer} />
        ))}
      </div>

      {pages > 1 ? (
        <nav aria-label="Topic pages" className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <p className="text-[13px] text-ink-3 tabular">
            {from + 1}–{Math.min(from + pageSize, items.length)} of {items.length} topics
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => go(page - 1)}
              disabled={page <= 1}
              aria-label="Previous page"
              className={cn(pager, "border-line-strong bg-surface text-ink-2 hover:text-ink disabled:pointer-events-none disabled:opacity-40")}
            >
              <ChevronLeft className="size-4" /> <span className="hidden sm:inline">Prev</span>
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => go(n)}
                aria-label={`Page ${n}`}
                aria-current={n === page ? "page" : undefined}
                className={cn(
                  pager,
                  n === page ? "border-transparent bg-primary text-on-primary" : "border-line-strong bg-surface text-ink-2 hover:text-ink",
                )}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={() => go(page + 1)}
              disabled={page >= pages}
              aria-label="Next page"
              className={cn(pager, "border-line-strong bg-surface text-ink-2 hover:text-ink disabled:pointer-events-none disabled:opacity-40")}
            >
              <span className="hidden sm:inline">Next</span> <ChevronRight className="size-4" />
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
