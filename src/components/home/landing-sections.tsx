import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Clock,
  House,
  IndianRupee,
  LockKeyhole,
  MessageSquare,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { LeafMark } from "@/components/layout/brand";
import { HeroPlant } from "./hero-plant";

/** Eyebrow pill + big title + one line, centred on phones and left on desktop. */
export function SectionIntro({ eyebrow, title, body, className }: { eyebrow: string; title: ReactNode; body?: string; className?: string }) {
  return (
    <div className={cn("mb-7 max-w-2xl sm:mb-10", className)}>
      <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-gold-ink sm:text-[13px]">
        <span aria-hidden className="h-px w-6 bg-gold" />
        {eyebrow}
      </span>
      <h2 className="mt-3 font-display text-[30px] font-medium leading-[1.08] sm:text-[48px]">{title}</h2>
      {body ? <p className="mt-3 text-[15px] leading-relaxed text-ink-2 sm:text-[17px]">{body}</p> : null}
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * How it works: three cards, each topped by a small mock of that step's screen.
 * --------------------------------------------------------------------------*/

function MockTopics({ rate }: { rate: string | null }) {
  const chips: { icon: LucideIcon; label: string; on?: boolean }[] = [
    { icon: BriefcaseBusiness, label: "Office politics", on: true },
    { icon: Sparkles, label: "Startup" },
    { icon: House, label: "Family" },
  ];
  return (
    <div className="flex flex-col items-center gap-2">
      {chips.map((c, i) => (
        <span
          key={c.label}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-medium shadow-sm",
            c.on ? "border-transparent bg-primary text-white" : "border-white/80 bg-white/90 text-ink",
            i === 1 && "-translate-x-6",
            i === 2 && "translate-x-5",
          )}
        >
          <c.icon className="size-3.5" /> {c.label}
          {c.on ? <Check className="size-3.5" /> : null}
        </span>
      ))}
      {rate ? (
        <span className="absolute bottom-3 right-3 rounded-xl bg-white px-2.5 py-1 font-heading text-[12px] font-bold text-accent-strong shadow-md">
          {rate}/min
        </span>
      ) : null}
    </div>
  );
}

function MockSchedule() {
  return (
    <div className="w-[78%] rounded-2xl bg-white/90 p-2.5 shadow-md">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1 text-[11.5px] font-semibold">
        <span className="flex items-center justify-center gap-1 rounded-lg bg-white py-1.5 text-accent-strong shadow-sm">
          <MessageSquare className="size-3" /> Chat
        </span>
        <span className="flex items-center justify-center gap-1 py-1.5 text-ink-3">
          <Phone className="size-3" /> Call
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[11px] font-medium tabular">
        {["10:00", "4:30", "7:00"].map((t, i) => (
          <span key={t} className={cn("rounded-lg py-1.5", i === 1 ? "bg-accent-soft text-accent-deep ring-1 ring-accent/30" : "bg-sunken text-ink-2")}>
            {t}
          </span>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-white">
        Pay by UPI <ArrowRight className="size-3" />
      </div>
    </div>
  );
}

function MockChat() {
  return (
    <div className="flex w-[80%] flex-col gap-1.5 text-[11.5px] leading-snug">
      <span className="inline-flex w-fit items-center gap-1 self-center rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-accent-strong">
        <LockKeyhole className="size-2.5" /> Private room
      </span>
      <span className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-ink shadow-sm">How did the meeting go?</span>
      <span className="w-fit max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-3 py-2 text-white shadow-sm">Better. I tried your approach.</span>
      <span className="inline-flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-white px-3 py-2 text-ink-3 shadow-sm">
        <span className="size-1 animate-pulse rounded-full bg-ink-3" />
        <span className="size-1 animate-pulse rounded-full bg-ink-3 [animation-delay:150ms]" />
        <span className="size-1 animate-pulse rounded-full bg-ink-3 [animation-delay:300ms]" />
      </span>
      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-xl bg-white px-2 py-1 text-[10px] font-semibold text-ink-2 shadow-md">
        <Video className="size-3 text-accent" /> Meet / Zoom
      </span>
    </div>
  );
}

export function HowItWorks({ rate }: { rate: string | null }) {
  const steps: { title: string; body: string; art: ReactNode; tile: string }[] = [
    {
      title: "Pick what's on your mind",
      body: "A startup decision, a hostile boss, a family rift. Choose the topic and see the price per minute up front.",
      art: <MockTopics rate={rate} />,
      tile: "bg-[linear-gradient(150deg,#eef4e3,#cfe0b8)]",
    },
    {
      title: "Choose chat or call, and a time",
      body: "Request the slot that suits you and pay by UPI. Your mentor confirms the time, or you get a full refund.",
      art: <MockSchedule />,
      tile: "bg-[linear-gradient(150deg,#f8efe2,#e9d3b2)]",
    },
    {
      title: "Talk privately",
      body: "Chats happen in a private room that opens before your session. For calls, we send a Google Meet or Zoom link.",
      art: <MockChat />,
      tile: "bg-[linear-gradient(150deg,#eaf1f4,#c6d8e2)]",
    },
  ];

  return (
    <div>
      <SectionIntro eyebrow="How it works" title={<>From worry to a plan, <em className="italic text-gold-ink">in three steps</em></>} body="No waiting lists. Pick a topic and a time, and your mentor takes it from there." />
      <ol className="relative grid gap-4 md:grid-cols-3 md:gap-5">
        {/* Dashed connector behind the cards on desktop */}
        <span aria-hidden className="absolute left-[16%] right-[16%] top-[92px] hidden border-t border-dashed border-gold/50 md:block" />
        {steps.map((s, i) => (
          <li key={s.title} className="group relative flex flex-col rounded-[26px] border border-line bg-surface p-2 shadow-[inset_0_1px_0_white] shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-pop)]">
            <div className={cn("relative grid h-[184px] place-items-center overflow-hidden rounded-[20px]", s.tile)}>
              <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(20_30_20/0.08)_1px,transparent_1.2px)] bg-[size:14px_14px] [mask-image:radial-gradient(70%_70%_at_50%_50%,black,transparent)]" />
              <span className="absolute left-3 top-3 grid size-9 place-items-center rounded-full border border-gold/40 bg-[#fbfaf6] font-display text-[15px] font-semibold italic text-gold-ink shadow-md">
                {i + 1}
              </span>
              {s.art}
            </div>
            <div className="relative px-3 pb-3 pt-4 sm:px-4 sm:pb-4">
              <span aria-hidden className="absolute right-4 top-1 font-display text-[64px] font-light italic leading-none text-gold/25">
                0{i + 1}
              </span>
              <h3 className="font-display text-[21px] font-medium">{s.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Trust: a dark statement card beside four promise cards.
 * --------------------------------------------------------------------------*/

const PROMISES: { icon: LucideIcon; title: string; body: string; tint: string }[] = [
  { icon: ShieldCheck, title: "Read by a person", body: "A real mentor reads every request before confirming it.", tint: "bg-[#dde8cf] text-[#2a5a33]" },
  { icon: IndianRupee, title: "Prices up front", body: "Chat and call rates per minute, shown before you book.", tint: "bg-[#efe1c9] text-[#7a4a1c]" },
  { icon: LockKeyhole, title: "Private, one-to-one", body: "Just you and your mentor, in a room no one else sees.", tint: "bg-[#d3e0e5] text-[#24506a]" },
  { icon: RotateCcw, title: "Refund if declined", body: "If your request isn't accepted, every rupee comes back.", tint: "bg-[#f3dccf] text-[#8a3f22]" },
];

export function TrustSection({ ctaHref }: { ctaHref: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr] lg:gap-5">
      <div className="bg-banner gold-edge relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[28px] p-6 text-white shadow-[var(--shadow-pop)] sm:p-9">
        <LeafMark className="absolute -bottom-12 -right-10 size-64 rotate-[-14deg] text-white/[0.06]" />
        <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full border border-white/10" />
        <div aria-hidden className="absolute -right-4 -top-4 size-40 rounded-full border border-white/10" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/30 bg-white/5 px-3 py-1 text-[12px] font-medium text-gold-light">
            <ShieldCheck className="size-3.5" /> Why people trust us
          </span>
          <p className="mt-4 max-w-[18ch] font-display text-[30px] font-medium leading-[1.08] sm:text-[42px]">
            For the conversations <em className="italic text-gold-light">you can&apos;t have anywhere else</em>
          </p>
          <p className="mt-3 max-w-md text-[14px] leading-relaxed text-white/80 sm:text-[15px]">
            Office games, a business at a crossroads, trouble at home. Talk it through with someone experienced, without judgement.
          </p>
        </div>
        <Link
          href={ctaHref}
          className="group/cta relative mt-6 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-[#fbfaf6] pl-5 pr-1.5 text-[14px] font-semibold text-[#173a20] shadow-[0_10px_24px_-8px_rgb(0_0_0/0.45)]"
        >
          Talk to a mentor
          <span className="grid size-9 place-items-center rounded-full bg-[linear-gradient(135deg,#24502d,#0e2615)] text-gold-light transition-transform group-hover/cta:translate-x-0.5">
            <ArrowRight className="size-4" />
          </span>
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4">
        {PROMISES.map((p) => (
          <li key={p.title} className="flex flex-col rounded-[24px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] transition-transform duration-300 hover:-translate-y-0.5 sm:p-6">
            <span className={cn("grid size-11 place-items-center rounded-[14px] sm:size-12", p.tint)}>
              <p.icon className="size-5 sm:size-6" strokeWidth={1.7} />
            </span>
            <h3 className="mt-4 font-display text-[16px] font-medium leading-snug sm:text-[20px]">{p.title}</h3>
            <p className="mt-1.5 text-[12.5px] leading-snug text-ink-2 sm:text-[14px] sm:leading-relaxed">{p.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * FAQ: native <details>, styled as soft cards.
 * --------------------------------------------------------------------------*/

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
      <SectionIntro
        className="mb-0"
        eyebrow="Questions"
        title={<>Good to know <em className="italic text-gold-ink">before you book</em></>}
        body="Still unsure? Start a chat and ask. You only pay for the minutes you book."
      />
      <div className="flex flex-col gap-2.5">
        {items.map((f, i) => (
          <details
            key={f.q}
            open={i === 0}
            className="group rounded-[20px] border border-line bg-surface shadow-[var(--shadow-card)] transition-colors open:border-gold/40 open:bg-[#fbf8f0]"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-[15px] font-semibold sm:p-5 sm:text-[16px] [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="grid size-8 shrink-0 place-items-center rounded-full border border-gold/40 text-gold-ink transition-transform duration-300 group-open:rotate-180">
                <ChevronDown className="size-4" />
              </span>
            </summary>
            <p className="-mt-1 px-4 pb-4 text-[14px] leading-relaxed text-ink-2 sm:px-5 sm:pb-5 sm:text-[15px]">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Closing call to action: dark card with the plant rising out of it.
 * --------------------------------------------------------------------------*/

export function ClosingCta({ primary, secondary }: { primary: { href: string; label: string }; secondary?: { href: string; label: string } }) {
  const points = ["Free account in under a minute", "Pay only when you book", "Full refund if not accepted"];
  return (
    <section className="relative mt-6 sm:mt-10">
      <div className="bg-banner gold-edge relative isolate overflow-hidden rounded-[30px] text-white shadow-[0_30px_60px_-28px_rgb(15_40_20/0.6)] lg:rounded-[36px]">
        <div aria-hidden className="absolute -left-24 -top-24 size-72 rounded-full border border-white/[0.08]" />
        <div aria-hidden className="absolute -left-10 -top-10 size-44 rounded-full border border-white/[0.08]" />
        <div aria-hidden className="absolute -bottom-12 right-[8%] h-32 w-[44%] rounded-[50%] bg-[#a9d18f]/30 blur-2xl" />
        <LeafMark className="absolute bottom-6 left-[46%] size-24 rotate-[24deg] text-white/[0.05]" />

        <div className="relative max-w-[640px] p-6 pb-[230px] sm:p-10 sm:pb-[260px] md:pb-10 lg:p-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/30 bg-white/5 px-3 py-1 text-[12px] font-medium text-gold-light sm:text-[13px]">
            <span aria-hidden className="size-1.5 rounded-full bg-gold-light shadow-[0_0_0_3px_rgb(232_211_166/0.25)]" /> Free to join
          </span>
          <h2 className="mt-4 font-display text-[36px] font-medium leading-[1.02] sm:text-[60px]">Ready <em className="italic text-gold-light">when you are</em></h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/80 sm:text-[17px]">
            Whatever is on your mind today, there&apos;s someone experienced ready to listen and help you plan the next step.
          </p>
          <ul className="mt-5 flex flex-col gap-2 sm:mt-6">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-[14px] text-white/90">
                <span className="grid size-5 place-items-center rounded-full border border-gold-light/40 text-gold-light">
                  <Check className="size-3" strokeWidth={2.5} />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={primary.href}
              className="group/cta inline-flex h-[52px] items-center gap-2 rounded-full bg-[#fbfaf6] pl-6 pr-2 text-[15px] font-semibold text-[#173a20] shadow-[0_10px_24px_-8px_rgb(0_0_0/0.45)]"
            >
              {primary.label}
              <span className="grid size-9 place-items-center rounded-full bg-[linear-gradient(135deg,#24502d,#0e2615)] text-gold-light transition-transform group-hover/cta:translate-x-0.5">
                <ArrowRight className="size-4" />
              </span>
            </Link>
            {secondary ? (
              <Link href={secondary.href} className="inline-flex h-[52px] items-center rounded-full border border-white/35 px-6 text-[15px] font-medium text-white hover:bg-white/10">
                {secondary.label}
              </Link>
            ) : null}
          </div>
        </div>

        <div aria-hidden className="absolute bottom-5 right-5 z-10 hidden items-center gap-2 rounded-2xl border border-white/25 bg-white/15 py-1.5 pl-1.5 pr-3 backdrop-blur-md lg:flex">
          <span className="grid size-8 place-items-center rounded-xl bg-white text-[#234d2c]">
            <Clock className="size-4" />
          </span>
          <span className="leading-tight">
            <span className="block text-[12.5px] font-semibold">Under a minute</span>
            <span className="block text-[11px] text-white/75">to sign up</span>
          </span>
        </div>
      </div>
      <HeroPlant id="cta" className="pointer-events-none absolute bottom-2 right-1/2 h-[250px] w-[240px] translate-x-1/2 sm:h-[290px] sm:w-[280px] md:-top-14 md:right-[4%] md:h-auto md:w-[36%] md:max-w-[400px] md:translate-x-0 lg:right-[7%]" />
    </section>
  );
}
