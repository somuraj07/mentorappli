"use client";

import {
  BellRing,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Clock,
  MessageSquare,
  Phone,
  RotateCcw,
  ShieldCheck,
  Siren,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Field, Select, Textarea } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import { cn } from "@/lib/cn";
import { formatMoney, formatTime } from "@/lib/format";
import { dateKeyInZone, wallClockToInstant, weekdayOfDateKey } from "@/core/time/zoned";
import { MENTORSHIP_CATEGORIES, priceFor, type BookingKind, type SessionMode } from "@/modules/consultants/domain/consultant";
import { requestAppointment } from "@/modules/appointments/presentation/actions";

interface Props {
  practice: {
    timezone: string;
    chatRate: number;
    callRate: number;
    emergencyChatRate: number;
    emergencyCallRate: number;
    workingDays: number[];
  };
  initialMode?: SessionMode;
  initialKind?: BookingKind;
  initialTopic?: string;
  viewerTimeZone: string;
  durations: readonly number[];
  horizonDays: number;
  /** Offered times must be at least this far from now. */
  minLeadMinutes: number;
  maxSlots: number;
}


const DAY_MS = 86_400_000;
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Rupees without trailing ".00" for whole amounts. */
const money = (paise: number) => formatMoney(paise).replace(/\.00$/, "");

const keyToUtcNoon = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d, 12);
};
const utcKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Every cell of a month view (Sunday-first, padded to whole weeks). Null = filler. */
function monthCells(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month, 1, 12));
  const days = new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: first.getUTCDay() }, () => null);
  for (let d = 1; d <= days; d++) cells.push(utcKey(Date.UTC(year, month, d, 12)));
  while (cells.length % 7) cells.push(null);
  return cells;
}


const longDay = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortDay = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export function BookingForm({
  practice,
  viewerTimeZone,
  durations,
  horizonDays,
  minLeadMinutes,
  maxSlots,
  initialMode = "CHAT",
  initialKind = "STANDARD",
  initialTopic,
}: Props) {
  const [kind, setKind] = useState<BookingKind>(initialKind);
  const [mode, setMode] = useState<SessionMode>(initialMode);
  const [duration, setDuration] = useState<number>(durations.includes(30) ? 30 : durations[0]);

  const emergency = kind === "EMERGENCY";
  const rates = emergency
    ? { CHAT: practice.emergencyChatRate, CALL: practice.emergencyCallRate }
    : { CHAT: practice.chatRate, CALL: practice.callRate };
  const rate = rates[mode];
  const price = priceFor(rate, duration);

  // ── Calendar (the client's own timezone; any day in range) ─────────────
  const today = useMemo(() => dateKeyInZone(new Date(), viewerTimeZone), [viewerTimeZone]);
  const lastDay = useMemo(() => utcKey(keyToUtcNoon(today) + horizonDays * DAY_MS), [today, horizonDays]);
  const isOpenDay = (key: string) => key >= today && key <= lastDay;
  const isUsualDay = (key: string) => practice.workingDays.includes(weekdayOfDateKey(key));

  const [view, setView] = useState(() => {
    const d = new Date(keyToUtcNoon(today));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  });
  const cells = useMemo(() => monthCells(view.year, view.month), [view]);
  const monthLabel = new Date(Date.UTC(view.year, view.month, 1, 12)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const canPrev = utcKey(Date.UTC(view.year, view.month, 0, 12)) >= today;
  const canNext = utcKey(Date.UTC(view.year, view.month + 1, 1, 12)) <= lastDay;
  const shiftMonth = (by: number) =>
    setView((v) => {
      const d = new Date(Date.UTC(v.year, v.month + by, 1, 12));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });

  const [date, setDate] = useState<string | null>(null);
  const [picks, setPicks] = useState<{ start: string; date: string }[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // ── Free time picker ───────────────────────────────────────────────────
  const [hour, setHour] = useState(5); // 1–12
  const [minute, setMinute] = useState(0); // 0–55 in 5-minute steps
  const [pm, setPm] = useState(true);
  const minuteOfDay = ((hour % 12) + (pm ? 12 : 0)) * 60 + minute;

  const pickedDays = new Set(picks.map((p) => p.date));

  function addPick() {
    setNotice(null);
    if (!date) return;
    const instant = wallClockToInstant(date, minuteOfDay, viewerTimeZone);
    const iso = instant.toISOString();
    if (picks.some((p) => p.start === iso)) return setNotice("You've already added that time.");
    if (picks.length >= maxSlots) return setNotice(`You can offer up to ${maxSlots} times. Remove one to add another.`);
    if (instant.getTime() < Date.now() + minLeadMinutes * 60_000) {
      return setNotice(`Pick a time at least ${minLeadMinutes / 60} hours from now.`);
    }
    setPicks((ps) => [...ps, { start: iso, date }].sort((a, b) => a.start.localeCompare(b.start)));
  }

  const changeDuration = (d: number) => setDuration(d);

  const { onSubmit, pending, fieldError } = useActionForm(requestAppointment);
  const ready = emergency || picks.length > 0;
  const what = mode === "CHAT" ? "chat" : "call";
  const slideLabel = !ready
    ? "Pick a time to continue"
    : price > 0
      ? `Slide to pay ${formatMoney(price)}`
      : emergency
        ? `Slide to request ${what} now`
        : `Slide to request ${what}`;
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="grid grid-cols-1 items-start gap-2.5 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-5"
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="durationMinutes" value={duration} />
      <input type="hidden" name="starts" value={JSON.stringify(emergency ? [] : picks.map((p) => p.start))} />

      <div className="flex min-w-0 flex-col gap-2.5 sm:gap-4">
        {/* 1. Type, mode, length */}
        <Step n={1} title="Choose your session">
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            <KindCard
              active={emergency}
              onClick={() => setKind("EMERGENCY")}
              icon={Siren}
              tone="emergency"
              title="Emergency"
              tag="Talk now"
              body="Mentor joins as soon as they accept"
              price={`${money(Math.min(practice.emergencyChatRate, practice.emergencyCallRate))}/min`}
            />
            <KindCard
              active={!emergency}
              onClick={() => setKind("STANDARD")}
              icon={CalendarDays}
              tone="standard"
              title="Standard"
              tag="Book a time"
              body={`Offer up to ${maxSlots} times, mentor picks one`}
              price={`${money(Math.min(practice.chatRate, practice.callRate))}/min`}
            />
          </div>

          <div className="mt-2.5 grid gap-2 sm:mt-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-3">
            <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-sunken p-1">
              {(
                [
                  { value: "CHAT", label: "Chat", icon: MessageSquare },
                  { value: "CALL", label: "Call", icon: Phone },
                ] as const
              ).map((m) => {
                const on = mode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setMode(m.value)}
                    className={cn(
                      "flex h-11 items-center justify-center gap-1.5 rounded-[11px] px-3 text-[13.5px] font-semibold transition-all sm:min-w-[118px]",
                      on ? "bg-surface text-accent-deep shadow-[0_2px_8px_-2px_rgb(23_45_28/0.25)]" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    <m.icon className="size-4" /> {m.label}
                    <span className={cn("text-[11.5px] font-medium tabular", on ? "text-gold-ink" : "text-ink-3")}>{money(rates[m.value])}</span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-5 gap-1 rounded-[14px] bg-sunken p-1" role="group" aria-label="Session length">
              {durations.map((d) => {
                const on = duration === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => changeDuration(d)}
                    aria-pressed={on}
                    className={cn(
                      "flex h-11 flex-col items-center justify-center rounded-[11px] text-[13px] font-semibold leading-tight transition-all",
                      on ? "bg-surface text-accent-deep shadow-[0_2px_8px_-2px_rgb(23_45_28/0.25)]" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {d}m
                    <span className={cn("text-[10px] font-medium tabular", on ? "text-gold-ink" : "text-ink-3")}>{money(priceFor(rate, d))}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Step>

        {emergency ? (
          <Step n={2} title="What happens next">
            <ol className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  { icon: ShieldCheck, title: "Pay by UPI", body: "Your mentor is alerted when payment lands." },
                  { icon: BellRing, title: "Urgent alert", body: "Sent straight away, any time of day." },
                  {
                    icon: mode === "CHAT" ? MessageSquare : Phone,
                    title: "Talk on accept",
                    body: mode === "CHAT" ? "The chat room opens right away." : "Your meeting link appears in Sessions.",
                  },
                  { icon: RotateCcw, title: "Refund if declined", body: "Every rupee comes back." },
                ] as const
              ).map((s, i) => (
                <li key={s.title} className="flex items-start gap-3 rounded-[14px] bg-danger-soft/40 p-3">
                  <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-surface text-danger shadow-sm">
                    <s.icon className="size-4" />
                    <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-danger text-[9px] font-bold text-white">{i + 1}</span>
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-semibold">{s.title}</span>
                    <span className="block text-[12.5px] leading-snug text-ink-2">{s.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Step>
        ) : (
          <div className="grid gap-2.5 sm:gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            {/* 2. Calendar */}
            <Step
              n={2}
              title="Pick a day"
              aside={
                <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-gold-ink tabular">
                  {picks.length}/{maxSlots} picked
                </span>
              }
            >
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  disabled={!canPrev}
                  aria-label="Previous month"
                  className="grid size-8 place-items-center rounded-full border border-line text-ink-2 transition-colors hover:border-gold/60 hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <p className="font-display text-[16px] font-medium sm:text-[17px]">{monthLabel}</p>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  disabled={!canNext}
                  aria-label="Next month"
                  className="grid size-8 place-items-center rounded-full border border-line text-ink-2 transition-colors hover:border-gold/60 hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
              <div className="grid grid-cols-7 text-center text-[10.5px] font-semibold text-ink-3">
                {WEEK.map((w) => (
                  <span key={w} className="py-1">
                    {w.slice(0, 2)}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {cells.map((key, i) => {
                  if (!key) return <span key={`f${i}`} />;
                  const open = isOpenDay(key);
                  const on = key === date;
                  const has = pickedDays.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={!open}
                      onClick={() => setDate(key)}
                      aria-pressed={on}
                      aria-label={`${longDay(key)}${open ? "" : ", unavailable"}${has ? ", has a picked time" : ""}`}
                      className={cn(
                        "relative grid h-10 place-items-center rounded-[10px] text-[13.5px] font-semibold tabular transition-all md:h-9 md:text-[13px]",
                        on
                          ? "bg-[linear-gradient(160deg,#2a5a33,#12301b)] text-white shadow-[0_6px_12px_-6px_rgb(15_40_20/0.7)]"
                          : open
                            ? isUsualDay(key)
                              ? "bg-raised/80 text-ink hover:bg-accent-soft"
                              : "bg-surface text-ink-2 ring-1 ring-inset ring-line hover:bg-accent-soft"
                            : "text-ink-3/40",
                        key === today && !on && "ring-1 ring-gold",
                      )}
                    >
                      {Number(key.slice(8))}
                      {has ? <span aria-hidden className={cn("absolute bottom-1 size-1 rounded-full", on ? "bg-gold-light" : "bg-gold")} /> : null}
                    </button>
                  );
                })}
              </div>
            </Step>

            {/* 3. Time: any time the client likes */}
            <Step n={3} title={date ? shortDay(date) : "Pick a time"} aside={<span className="text-[11px] text-ink-3">{viewerTimeZone.replace(/_/g, " ")}</span>}>
              {!date ? (
                <p className="flex items-center gap-2 rounded-[14px] bg-sunken/70 px-3 py-3 text-[13px] text-ink-2">
                  <CalendarDays className="size-4 shrink-0 text-gold-ink" /> Choose a day above, then set any time you like.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div className="size-[68px] shrink-0">
                      <MiniClock minuteOfDay={minuteOfDay} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-[26px] font-medium leading-none tabular">
                        {hour}:{String(minute).padStart(2, "0")}
                        <span className="ml-1 font-sans text-[13px] font-semibold text-gold-ink">{pm ? "PM" : "AM"}</span>
                      </p>
                      <p className="mt-1 text-[11.5px] text-ink-3">Swipe the wheels to set any time</p>
                    </div>
                  </div>

                  {/* Wheels */}
                  <div className="relative grid grid-cols-[1fr_auto_1fr_1fr] items-center rounded-[16px] border border-line bg-[linear-gradient(180deg,var(--color-raised),var(--color-surface)_35%,var(--color-surface)_65%,var(--color-raised))] px-2">
                    <span aria-hidden className="pointer-events-none absolute inset-x-2 top-1/2 h-10 -translate-y-1/2 rounded-[12px] border border-gold/40 bg-gold-soft/50" />
                    <Wheel label="Hour" items={HOURS} value={hour} onChange={setHour} format={(h) => String(h)} />
                    <span aria-hidden className="relative z-10 font-display text-[22px] font-medium text-ink-3">:</span>
                    <Wheel label="Minute" items={MINUTES} value={minute} onChange={setMinute} format={(m) => String(m).padStart(2, "0")} />
                    <Wheel label="AM or PM" items={MERIDIEM} value={pm ? 1 : 0} onChange={(v) => setPm(v === 1)} format={(v) => (v ? "PM" : "AM")} />
                  </div>

                  <button
                    type="button"
                    onClick={addPick}
                    disabled={picks.length >= maxSlots}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[12px] border border-gold/50 bg-gold-soft text-[13.5px] font-semibold text-gold-ink transition-colors hover:bg-gold-soft/70 disabled:opacity-50"
                  >
                    <Check className="size-4" /> Add {hour}:{String(minute).padStart(2, "0")} {pm ? "PM" : "AM"}
                    <span className="font-medium text-ink-3">· {picks.length}/{maxSlots}</span>
                  </button>
                </div>
              )}
              {date && !isUsualDay(date) ? (
                <p className="mt-2 text-[11.5px] text-ink-3">Your mentor doesn&apos;t usually work this day, but you can still offer it.</p>
              ) : null}

              {picks.length ? (
                <ul className="mt-3 flex flex-wrap gap-1.5 border-t border-dashed border-line pt-3">
                  {picks.map((p, i) => (
                    <li key={p.start} className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold-soft/60 py-1 pl-1 pr-1.5 text-[12px] font-medium">
                      <span className="grid size-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-white">{i + 1}</span>
                      {shortDay(p.date)} · {formatTime(new Date(p.start), viewerTimeZone)}
                      <button
                        type="button"
                        onClick={() => setPicks((ps) => ps.filter((x) => x.start !== p.start))}
                        aria-label="Remove this time"
                        className="grid size-5 place-items-center rounded-full text-ink-3 hover:bg-surface hover:text-danger"
                      >
                        <X className="size-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {notice ? <p className="mt-3 rounded-[10px] bg-gold-soft px-3 py-2 text-[12.5px] text-gold-ink">{notice}</p> : null}
              {fieldError("starts") ? <p className="mt-2 text-[12.5px] text-danger">{fieldError("starts")}</p> : null}
            </Step>
          </div>
        )}

        {/* Topic */}
        <Step n={emergency ? 3 : 4} title="What's on your mind?">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <Field label="Topic" error={fieldError("topic")}>
              {(p) => (
                <Select {...p} name="topic" defaultValue={initialTopic ?? ""} required>
                  <option value="" disabled>
                    Choose a topic
                  </option>
                  {MENTORSHIP_CATEGORIES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Anything to share? (optional)" error={fieldError("details")}>
              {(p) => <Textarea {...p} name="details" rows={2} maxLength={2000} placeholder="A little context helps your mentor prepare" />}
            </Field>
          </div>
        </Step>
      </div>

      {/* Summary: sticky card on desktop */}
      <aside className="hidden lg:sticky lg:top-24 lg:block">
        <Summary
          emergency={emergency}
          what={what}
          duration={duration}
          rate={rate}
          price={price}
          picks={picks}
          viewerTimeZone={viewerTimeZone}
          maxSlots={maxSlots}
          action={<SlideToPay disabled={!ready} pending={pending} label={slideLabel} emergency={emergency} onComplete={submit} />}
        />
      </aside>

      {/* Phones and tablets: bottom sheet with the slider */}
      <div className="fixed inset-x-0 bottom-0 z-40 rounded-t-[28px] border-t border-gold/30 bg-surface/95 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-18px_40px_-18px_rgb(15_40_20/0.45)] backdrop-blur-xl sm:px-5 lg:hidden">
        <span aria-hidden className="mx-auto mb-2 block h-1 w-10 rounded-full bg-line-strong" />
        <div className="mx-auto max-w-xl">
          <div className="mb-2.5 flex items-end justify-between gap-3 px-1">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-gold-ink">
                {emergency ? <Siren className="size-3.5 text-danger" /> : <CalendarDays className="size-3.5" />}
                {emergency ? "Emergency · starts on accept" : `${picks.length}/${maxSlots} times offered`}
              </p>
              <p className="mt-0.5 truncate text-[12px] text-ink-3">
                {duration} min {what} · {money(rate)}/min
              </p>
            </div>
            <p className="shrink-0 font-display text-[26px] font-medium leading-none tabular">{formatMoney(price)}</p>
          </div>
          <SlideToPay disabled={!ready} pending={pending} label={slideLabel} emergency={emergency} onComplete={submit} />
        </div>
      </div>
    </form>
  );
}

// ── Pieces ─────────────────────────────────────────────────────────────────

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const MERIDIEM = [0, 1];
const ROW = 40;

/**
 * iOS-style scroll wheel: swipe or scroll, it snaps to the row in the middle
 * band. Tap a row to jump to it; arrow keys step through values.
 */
function Wheel({
  label,
  items,
  value,
  onChange,
  format,
}: {
  label: string;
  items: number[];
  value: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const settle = useRef<number | null>(null);
  const index = Math.max(0, items.indexOf(value));

  // Keep the scroll position in step with the value (first paint, taps, keys).
  useEffect(() => {
    const el = ref.current;
    if (el && Math.round(el.scrollTop / ROW) !== index) el.scrollTo({ top: index * ROW, behavior: "smooth" });
  }, [index]);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = index * ROW;
    // Only on mount: later changes scroll smoothly above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onScroll() {
    if (settle.current) window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const i = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / ROW)));
      if (items[i] !== value) onChange(items[i]);
    }, 90);
  }

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${label}-${value}`}
      tabIndex={0}
      onScroll={onScroll}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const i = Math.min(items.length - 1, Math.max(0, index + (e.key === "ArrowDown" ? 1 : -1)));
          onChange(items[i]);
        }
      }}
      className="relative z-10 h-[160px] snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-[12px] outline-none [-ms-overflow-style:none] [mask-image:linear-gradient(transparent,black_30%,black_70%,transparent)] [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-gold/60 [&::-webkit-scrollbar]:hidden"
      style={{ paddingBlock: `${(160 - ROW) / 2}px` }}
    >
      {items.map((v) => {
        const on = v === value;
        return (
          <button
            key={v}
            id={`${label}-${v}`}
            type="button"
            role="option"
            aria-selected={on}
            tabIndex={-1}
            onClick={() => onChange(v)}
            className={cn(
              "flex w-full snap-center items-center justify-center font-display tabular transition-[color,font-size] duration-150",
              on ? "text-[22px] font-semibold text-accent-deep" : "text-[17px] text-ink-3",
            )}
            style={{ height: ROW }}
          >
            {format(v)}
          </button>
        );
      })}
    </div>
  );
}

/** Small analog clock that follows the picked time. */
function MiniClock({ minuteOfDay }: { minuteOfDay: number }) {
  const h = (minuteOfDay / 60) % 12;
  const m = minuteOfDay % 60;
  return (
    <svg viewBox="0 0 100 100" className="size-full drop-shadow-[0_8px_14px_rgb(15_40_20/0.25)]" aria-hidden>
      <circle cx="50" cy="50" r="48" fill="#c3a165" />
      <circle cx="50" cy="50" r="44" fill="#fdfbf5" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="50" y1="10" x2="50" y2={i % 3 === 0 ? 17 : 14} stroke={i % 3 === 0 ? "#16201a" : "#a59a82"} strokeWidth={i % 3 === 0 ? 2.4 : 1.4} strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <line x1="50" y1="50" x2="50" y2="29" stroke="#173a20" strokeWidth="4" strokeLinecap="round" style={{ transform: `rotate(${h * 30 + m * 0.5}deg)`, transformOrigin: "50px 50px", transition: "transform 400ms cubic-bezier(0.2,0,0,1)" }} />
      <line x1="50" y1="55" x2="50" y2="18" stroke="#2a5a33" strokeWidth="2.2" strokeLinecap="round" style={{ transform: `rotate(${m * 6}deg)`, transformOrigin: "50px 50px", transition: "transform 400ms cubic-bezier(0.2,0,0,1)" }} />
      <circle cx="50" cy="50" r="3.5" fill="#c3a165" stroke="#173a20" strokeWidth="1.2" />
    </svg>
  );
}

function Step({ n, title, aside, children }: { n: number; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[18px] border border-line bg-surface/85 p-3 shadow-[var(--shadow-card)] sm:rounded-[20px] sm:p-4">
      <header className="mb-2.5 flex items-center justify-between gap-3 sm:mb-3">
        <h2 className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-full border border-gold/50 font-display text-[12px] font-semibold italic text-gold-ink">
            {n}
          </span>
          <span className="truncate font-display text-[16.5px] font-medium sm:text-[18px]">{title}</span>
        </h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

function KindCard({
  active,
  onClick,
  icon: Icon,
  tone,
  title,
  tag,
  body,
  price,
}: {
  active: boolean;
  onClick: () => void;
  icon: LucideIcon;
  tone: "emergency" | "standard";
  title: string;
  tag: string;
  body: string;
  price: string;
}) {
  const em = tone === "emergency";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative isolate flex flex-col items-start overflow-hidden rounded-[16px] border p-3 text-left transition-all duration-200 sm:p-3.5",
        active
          ? em
            ? "border-transparent bg-[linear-gradient(150deg,#7c1d14,#b13626_60%,#d0553f)] text-white shadow-[0_14px_28px_-16px_rgb(140_30_20/0.8)]"
            : "bg-banner gold-edge border-transparent text-white shadow-[0_14px_28px_-16px_rgb(15_40_20/0.8)]"
          : "border-line bg-surface hover:border-gold/50",
      )}
    >
      {active ? <span aria-hidden className="absolute -right-8 -top-8 -z-10 size-24 rounded-full border border-white/15" /> : null}
      <div className="flex w-full items-center gap-2">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-[10px]",
            active ? "bg-white/15 text-white" : em ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent-strong",
          )}
        >
          <Icon className={cn("size-[18px]", em && active && "animate-pulse motion-reduce:animate-none")} />
        </span>
        <span className="min-w-0">
          <span className="block font-display text-[16px] font-medium leading-tight sm:text-[17px]">{title}</span>
          <span className={cn("block text-[11px] font-semibold", active ? "text-white/75" : em ? "text-danger" : "text-gold-ink")}>{tag}</span>
        </span>
        <span
          className={cn(
            "ml-auto grid size-5 shrink-0 place-items-center rounded-full border",
            active ? "border-white bg-white text-ink" : "border-line-strong text-transparent",
          )}
        >
          <Check className="size-3" strokeWidth={3} />
        </span>
      </div>
      <span className={cn("mt-2 block text-[11.5px] leading-snug sm:text-[12px]", active ? "text-white/80" : "text-ink-2")}>{body}</span>
      <span className={cn("mt-2 text-[12px] font-semibold tabular", active ? "text-gold-light" : em ? "text-danger" : "text-accent-strong")}>
        from {price}
      </span>
    </button>
  );
}

/**
 * Slide-to-pay: drag the knob to the end to submit. Pressing Enter or Space on
 * the knob also submits, so keyboard and screen-reader users aren't stuck.
 */
function SlideToPay({
  disabled,
  pending,
  label,
  emergency,
  onComplete,
}: {
  disabled: boolean;
  pending: boolean;
  label: string;
  emergency: boolean;
  onComplete: () => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; max: number } | null>(null);
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState(false);

  // Spring back if the submit was rejected (validation error) or the state changed.
  useEffect(() => {
    if (!pending) {
      setDone(false);
      setX(0);
    }
  }, [pending]);
  useEffect(() => {
    if (disabled) setX(0);
  }, [disabled]);

  const knob = 52;
  const maxOf = () => (track.current ? track.current.clientWidth - knob - 8 : 0);

  function finish() {
    setX(maxOf());
    setDone(true);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(30);
    onComplete();
  }

  const progress = (() => {
    const max = maxOf();
    return max > 0 ? Math.min(1, x / max) : 0;
  })();
  const busy = done || pending;

  return (
    <div
      ref={track}
      className={cn(
        "relative isolate h-[60px] select-none overflow-hidden rounded-full p-1 ring-1 ring-inset ring-gold-light/30 transition-[opacity,box-shadow]",
        emergency
          ? "bg-[linear-gradient(150deg,#c4432f,#7c1d14)] shadow-[0_12px_28px_-12px_rgb(160_40_25/0.85)]"
          : "bg-[linear-gradient(160deg,#2f6b3a,#0e2615)] shadow-[0_12px_28px_-12px_rgb(15_40_20/0.85)]",
        disabled && "opacity-45 shadow-none",
      )}
    >
      <span aria-hidden className="grain absolute inset-0 -z-10 rounded-full" />
      {/* Inner top highlight */}
      <span aria-hidden className="absolute inset-x-6 top-0 -z-10 h-px bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.4),transparent)]" />
      {/* Filled trail, gold as it fills */}
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-full bg-[linear-gradient(90deg,rgb(232_211_166/0.15),rgb(232_211_166/0.45))]"
        style={{ width: `calc(${knob}px + ${x}px)`, transition: dragging ? "none" : "width 300ms cubic-bezier(0.2,0,0,1)" }}
      />
      {/* Guide chevrons drifting to the right */}
      {!disabled && !busy ? (
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-5 flex items-center gap-0.5 text-white/50" style={{ opacity: 1 - progress * 2 }}>
          {[0, 1, 2].map((i) => (
            <ChevronRight key={i} className="size-4 motion-safe:animate-[nudge_1.4s_ease-in-out_infinite]" style={{ animationDelay: `${i * 160}ms` }} />
          ))}
        </span>
      ) : null}
      {/* Label with a moving sheen */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 grid place-items-center px-14 text-[14.5px] font-semibold tracking-[0.01em] text-white"
        style={{ opacity: busy ? 1 : 1 - progress * 1.4 }}
      >
        <span className="bg-[linear-gradient(90deg,rgb(255_255_255/0.55)_0%,#fff_45%,rgb(255_255_255/0.55)_90%)] bg-[length:200%_100%] bg-clip-text text-transparent motion-safe:animate-[sheen_2.4s_linear_infinite]">
          {busy ? "Opening checkout…" : label}
        </span>
      </span>
      <button
        type="button"
        disabled={disabled || busy}
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            finish();
          }
        }}
        onPointerDown={(e) => {
          if (disabled || busy) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = { x: e.clientX - x, max: maxOf() };
          setDragging(true);
        }}
        onPointerMove={(e) => {
          if (!start.current) return;
          setX(Math.max(0, Math.min(start.current.max, e.clientX - start.current.x)));
        }}
        onPointerUp={() => {
          if (!start.current) return;
          const reached = x >= start.current.max * 0.88;
          start.current = null;
          setDragging(false);
          if (reached) finish();
          else setX(0);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDragging(false);
          setX(0);
        }}
        className={cn(
          "relative z-10 grid size-[52px] touch-none place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff,#f1e7cf)] text-[#173a20] shadow-[0_6px_16px_rgb(0_0_0/0.35),inset_0_-2px_0_rgb(195_161_101/0.45)] outline-none ring-2 ring-gold-light/70 focus-visible:ring-4 disabled:cursor-not-allowed",
          !disabled && !busy && !dragging && x === 0 && "motion-safe:animate-[knob-hint_2.6s_ease-in-out_infinite]",
        )}
        style={{ transform: `translateX(${x}px)`, transition: dragging ? "none" : "transform 300ms cubic-bezier(0.2,0,0,1)" }}
      >
        {busy ? (
          <span className="size-5 animate-spin rounded-full border-2 border-[#173a20]/25 border-t-[#173a20]" />
        ) : (
          <ChevronsRight className={cn("size-6", emergency && "text-danger")} strokeWidth={2.4} />
        )}
      </button>
    </div>
  );
}

function Summary({
  emergency,
  what,
  duration,
  rate,
  price,
  picks,
  viewerTimeZone,
  maxSlots,
  action,
}: {
  emergency: boolean;
  what: string;
  duration: number;
  rate: number;
  price: number;
  picks: { start: string; date: string }[];
  viewerTimeZone: string;
  maxSlots: number;
  action: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-surface shadow-[var(--shadow-pop)]">
      <div className={cn("relative isolate overflow-hidden px-4 py-3.5 text-white", emergency ? "bg-[linear-gradient(150deg,#7c1d14,#b13626)]" : "bg-banner")}>
        <span aria-hidden className="grain absolute inset-0 -z-10" />
        <p className="text-[11px] font-medium text-gold-light">Your session</p>
        <p className="font-display text-[20px] font-medium leading-tight">
          {emergency ? "Emergency" : "Standard"} {what}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-white/80">
          <Clock className="size-3.5" /> {duration} min · {money(rate)}/min
        </p>
      </div>

      <div className="p-4">
        {emergency ? (
          <p className="flex items-start gap-2 rounded-[12px] bg-danger-soft/60 p-3 text-[12.5px] leading-snug text-ink-2">
            <Siren className="mt-0.5 size-4 shrink-0 text-danger" />
            <span>
              <span className="font-semibold text-ink">Starts when your mentor accepts.</span> Full refund if they can&apos;t.
            </span>
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {Array.from({ length: maxSlots }, (_, i) => {
              const p = picks[i];
              return p ? (
                <li key={p.start} className="flex items-center gap-2.5 rounded-[12px] border border-gold/30 bg-gold-soft/50 px-2.5 py-2 text-[12.5px]">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-gold text-[10px] font-bold text-white">{i + 1}</span>
                  <span className="truncate font-semibold">{shortDay(p.date)}</span>
                  <span className="ml-auto shrink-0 text-ink-2 tabular">{formatTime(new Date(p.start), viewerTimeZone)}</span>
                </li>
              ) : (
                <li key={`e${i}`} className="flex items-center gap-2.5 rounded-[12px] border border-dashed border-line-strong px-2.5 py-2 text-[12px] text-ink-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full border border-line-strong text-[10px] font-semibold">{i + 1}</span>
                  {i === 0 ? "Pick a time" : "Optional"}
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 flex items-end justify-between border-t border-dashed border-line pt-3">
          <div>
            <p className="text-[11.5px] text-ink-3">Total</p>
            <p className="font-display text-[26px] font-medium leading-none tabular">{formatMoney(price)}</p>
          </div>
          <p className="text-right text-[11px] leading-snug text-ink-3">
            {duration} × {money(rate)}
            <br />
            {price > 0 ? "+ ₹0.01–0.99 UPI id" : "No charge"}
          </p>
        </div>
        <div className="mt-3">{action}</div>
        <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11.5px] text-ink-3">
          <ShieldCheck className="size-3.5 text-accent" /> Full refund if not accepted
        </p>
      </div>
    </div>
  );
}
