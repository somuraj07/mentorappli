"use client";

import { BriefcaseBusiness, ChevronRight, HeartHandshake, Landmark, LayoutGrid, Search, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { topicGroup, type TopicGroup } from "./category-icon";
import { TopicCards, type TopicCardOffer } from "./topic-card";
import type { TopicCardItem } from "./topic-card-items";

const CHIPS: { key: TopicGroup | "all"; label: string; icon: LucideIcon }[] = [
  { key: "all", label: "All topics", icon: LayoutGrid },
  { key: "work", label: "Work", icon: BriefcaseBusiness },
  { key: "public", label: "Society", icon: Landmark },
  { key: "personal", label: "Personal", icon: HeartHandshake },
];

/**
 * The home screen body: search pill, hero, category tiles, a reminder strip and
 * the featured topic grid. Search and tiles filter the grid in place.
 */
export function TopicExplorer({
  items,
  offer,
  hero,
  reminder,
  title = "Featured topics",
  seeAllHref,
  otherHref,
}: {
  items: TopicCardItem[];
  offer: TopicCardOffer;
  hero?: ReactNode;
  reminder?: ReactNode;
  title?: string;
  seeAllHref?: string;
  /** Where "describe it yourself" goes when nothing matches. */
  otherHref: string;
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<TopicGroup | "all">("all");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) => (group === "all" || topicGroup(i.topic) === group) && (!q || i.topic.toLowerCase().includes(q)),
    );
  }, [items, query, group]);

  return (
    <div className="flex flex-col">
      {/* Search */}
      <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
        <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-2" strokeWidth={1.8} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search topics: startup, family, office…"
          aria-label="Search topics"
          className="h-[52px] w-full rounded-full border border-line bg-surface pl-12 pr-12 text-[15px] text-ink shadow-[var(--shadow-card)] outline-none transition-[border-color,box-shadow] placeholder:text-ink-3 focus:border-accent/40 focus:shadow-[0_0_0_4px_rgb(47_107_58/0.12)] [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-2 hover:bg-sunken hover:text-ink"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </form>

      {hero}

      {/* Category tiles */}
      <div role="group" aria-label="Filter topics" className="mt-5 grid grid-cols-4 gap-2.5 sm:mt-7 sm:flex sm:gap-3">
        {CHIPS.map((c) => {
          const active = c.key === group;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setGroup(c.key)}
              aria-pressed={active}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-[18px] border px-1 py-3 text-[12px] font-medium transition-all duration-200 sm:w-[120px] sm:py-4 sm:text-[13px]",
                active
                  ? "border-transparent bg-accent-soft text-accent-deep shadow-[inset_0_0_0_1px_rgb(47_107_58/0.12)]"
                  : "border-line bg-surface text-ink hover:border-accent/30 hover:bg-raised",
              )}
            >
              <c.icon className={cn("size-6 sm:size-7", active ? "text-accent-strong" : "text-accent")} strokeWidth={1.6} />
              <span className="max-w-full truncate">{c.label}</span>
            </button>
          );
        })}
      </div>

      {reminder ? <div className="mt-4 sm:mt-6">{reminder}</div> : null}

      {/* Featured grid */}
      <section aria-labelledby="featured-heading" className="mt-7 sm:mt-10">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="featured-heading" className="font-display text-[23px] font-medium sm:text-[30px]">
            {query ? `Results for “${query.trim()}”` : title}
          </h2>
          {seeAllHref ? (
            <Link href={seeAllHref} className="inline-flex items-center gap-0.5 text-[14px] font-semibold text-accent-strong hover:text-accent-deep">
              See all <ChevronRight className="size-4" />
            </Link>
          ) : null}
        </div>

        {shown.length ? (
          <TopicCards key={`${group}|${query}`} items={shown} offer={offer} />
        ) : (
          <div className="flex flex-col items-center rounded-[22px] border border-dashed border-line-strong bg-surface px-6 py-10 text-center">
            <p className="font-heading text-[16px] font-semibold">No topic matches that</p>
            <p className="mt-1 max-w-sm text-[14px] text-ink-2">That&apos;s fine. Book a session and describe it in your own words.</p>
            <Link
              href={otherHref}
              className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-[14px] font-semibold text-on-primary hover:bg-accent-deep"
            >
              Describe it yourself
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
