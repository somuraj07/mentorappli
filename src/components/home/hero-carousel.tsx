"use client";

import { ArrowRight, LockKeyhole, MessagesSquare, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { LeafMark } from "@/components/layout/brand";
import { HeroPlant } from "./hero-plant";

export interface HeroSlide {
  eyebrow?: string;
  title: string;
  /** Last words of the headline, set in gold italic. */
  accent?: string;
  body: string;
  cta: { href: string; label: string };
  secondary?: { href: string; label: string };
}

/** Promises the product keeps, shown as frosted chips floating by the plant. */
const CHIPS: { icon: LucideIcon; label: string; sub: string }[] = [
  { icon: MessagesSquare, label: "Chat or call", sub: "Your choice" },
  { icon: LockKeyhole, label: "Private", sub: "One-to-one" },
];

const chip =
  "pointer-events-none absolute z-10 flex items-center gap-2 rounded-2xl border border-gold-light/30 bg-white/10 py-1.5 pl-1.5 pr-3 text-white shadow-[0_12px_30px_-12px_rgb(0_0_0/0.45)] backdrop-blur-md";

/**
 * Deep green hero card in the botanical style: eyebrow pill, big headline, one
 * line of copy, a white pill action (plus an optional outline one) and slide dots
 * on the left; a potted plant on the right that rises above the card's top edge,
 * with frosted promise chips floating beside it. Advances every 6s unless the
 * reader is hovering or prefers reduced motion.
 */
export function HeroCarousel({ slides, className }: { slides: HeroSlide[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => window.clearInterval(t);
  }, [slides.length, paused]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn("relative mt-7 sm:mt-10", className)}
    >
      <div className="bg-banner relative isolate min-h-[230px] overflow-hidden gold-edge rounded-[28px] text-white shadow-[0_40px_80px_-30px_rgb(10_30_15/0.7)] sm:min-h-[340px] lg:min-h-[400px] lg:rounded-[36px]">
        {/* Decor: rings behind the plant, faint leaves, a soft floor light, a fine top edge */}
        <div aria-hidden className="absolute -right-[8%] top-1/2 aspect-square w-[62%] -translate-y-1/2 rounded-full border border-white/[0.08]" />
        <div aria-hidden className="absolute -right-[2%] top-1/2 aspect-square w-[46%] -translate-y-1/2 rounded-full border border-white/[0.10]" />
        <div aria-hidden className="absolute right-[8%] top-1/2 aspect-square w-[28%] -translate-y-1/2 rounded-full bg-[#b8dca0]/10 blur-xl" />
        <LeafMark className="absolute -bottom-10 -left-8 size-48 rotate-[18deg] text-white/[0.05] sm:size-72" />
        <LeafMark className="absolute -top-6 left-[38%] size-24 -rotate-[30deg] text-white/[0.04] sm:size-40" />
        <div aria-hidden className="absolute -bottom-12 right-[6%] h-32 w-[48%] rounded-[50%] bg-[#a9d18f]/30 blur-2xl" />
        <div aria-hidden className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/10" />

        <div className="relative grid">
          {slides.map((slide, i) => (
            <div
              key={slide.title}
              aria-hidden={i !== index}
              className={cn(
                "col-start-1 row-start-1 flex max-w-[60%] flex-col p-5 pb-12 transition-all duration-500 ease-[var(--ease-out-soft)] sm:max-w-[54%] sm:p-10 sm:pb-16 lg:p-14 lg:pb-20",
                i === index ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0",
              )}
            >
              {slide.eyebrow ? (
                <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10.5px] font-medium text-white/90 backdrop-blur sm:mb-5 sm:px-3 sm:text-[13px]">
                  <span aria-hidden className="size-1.5 rounded-full bg-gold-light shadow-[0_0_0_3px_rgb(232_211_166/0.25)]" />
                  {slide.eyebrow}
                </span>
              ) : null}
              <h2 className="font-display text-[25px] font-medium leading-[1.06] sm:text-[44px] lg:text-[58px]">
                {slide.title}
                {slide.accent ? (
                  <>
                    {" "}
                    <em className="font-normal italic text-gold-light">{slide.accent}</em>
                  </>
                ) : null}
              </h2>
              <p className="mt-2 max-w-[36ch] text-[12.5px] leading-snug text-white/80 sm:mt-4 sm:text-[16px] lg:text-[18px]">{slide.body}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
                <Link
                  href={slide.cta.href}
                  tabIndex={i === index ? undefined : -1}
                  className="group/cta inline-flex h-10 items-center gap-2 rounded-full bg-[#fbfaf6] pl-4 pr-1.5 text-[13px] font-semibold text-[#173a20] shadow-[0_10px_24px_-8px_rgb(0_0_0/0.45)] transition-transform hover:-translate-y-px sm:h-[52px] sm:pl-6 sm:pr-2 sm:text-[15px]"
                >
                  {slide.cta.label}
                  <span className="grid size-7 place-items-center rounded-full bg-[linear-gradient(135deg,#24502d,#0e2615)] text-gold-light transition-transform group-hover/cta:translate-x-0.5 sm:size-9">
                    <ArrowRight className="size-3.5 sm:size-4" />
                  </span>
                </Link>
                {slide.secondary ? (
                  <Link
                    href={slide.secondary.href}
                    tabIndex={i === index ? undefined : -1}
                    className="hidden h-[52px] items-center rounded-full border border-white/35 px-6 text-[15px] font-medium text-white transition-colors hover:bg-white/10 sm:inline-flex"
                  >
                    {slide.secondary.label}
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {slides.length > 1 ? (
          <div className="absolute bottom-4 left-5 flex items-center gap-1.5 sm:bottom-8 sm:left-10 lg:left-14">
            {slides.map((s, i) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === index ? "w-6 bg-gold-light" : "w-1.5 bg-white/40 hover:bg-white/70",
                )}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* The plant sits outside the clipped card so its leaves can break the top edge. */}
      <HeroPlant className="pointer-events-none absolute -top-8 bottom-2 right-0 w-[46%] max-w-[460px] sm:-top-12 sm:right-6 sm:w-[40%] lg:-top-16 lg:right-14 lg:w-[36%]" />

      {/* Floating chips */}
      {CHIPS.map((c, i) => (
        <div
          key={c.label}
          aria-hidden
          className={cn(
            chip,
            i === 0 && "right-[30%] top-[18%] hidden sm:flex lg:right-[33%]",
            i === 1 && "bottom-[16%] right-[3%] hidden md:flex lg:right-[5%]",
          )}
        >
          <span className="grid size-8 place-items-center rounded-xl bg-[#fbfaf6] text-gold-ink">
            <c.icon className="size-4" strokeWidth={1.9} />
          </span>
          <span className="leading-tight">
            <span className="block text-[12.5px] font-semibold">{c.label}</span>
            <span className="block text-[11px] text-white/75">{c.sub}</span>
          </span>
        </div>
      ))}
    </section>
  );
}
