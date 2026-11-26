"use client";

import { MessageSquare, Phone } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form-controls";
import { Alert, Skeleton } from "@/components/ui/primitives";
import { useActionForm } from "@/components/ui/use-action-form";
import { cn } from "@/lib/cn";
import { formatMoney, formatTime } from "@/lib/format";
import { dateKeyInZone, minuteOfDayInZone, weekdayOfDateKey } from "@/core/time/zoned";
import { priceFor, type SessionMode } from "@/modules/consultants/domain/consultant";
import { getBookableSlots, requestAppointment } from "@/modules/appointments/presentation/actions";

interface Props {
  consultant: { id: string; name: string; timezone: string; chatRate: number; callRate: number; workingDays: number[] };
  initialMode?: SessionMode;
  viewerTimeZone: string;
  durations: readonly number[];
  daysAhead: number;
}

type Slots =
  | { state: "loading" }
  | { state: "ready"; items: { start: string; available: boolean }[] }
  | { state: "error"; message: string };

const DAY_MS = 86_400_000;

function nextDateKeys(timeZone: string, count: number) {
  const today = dateKeyInZone(new Date(), timeZone);
  const [y, m, d] = today.split("-").map(Number);
  const base = Date.UTC(y, m - 1, d, 12);
  return Array.from({ length: count }, (_, i) => new Date(base + i * DAY_MS).toISOString().slice(0, 10));
}

const dayLabel = (key: string) => {
  const date = new Date(`${key}T12:00:00Z`);
  return {
    weekday: date.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }),
    day: date.getUTCDate(),
    month: date.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
  };
};

function partOfDay(iso: string, tz: string) {
  const m = minuteOfDayInZone(new Date(iso), tz);
  return m < 12 * 60 ? "Morning" : m < 17 * 60 ? "Afternoon" : "Evening";
}

export function BookingForm({ consultant, viewerTimeZone, durations, daysAhead, initialMode = "CHAT" }: Props) {
  const [mode, setMode] = useState<SessionMode>(initialMode);
  const rate = mode === "CHAT" ? consultant.chatRate : consultant.callRate;
  const days = useMemo(() => nextDateKeys(consultant.timezone, daysAhead), [consultant.timezone, daysAhead]);
  const isWorkingDay = (key: string) => consultant.workingDays.includes(weekdayOfDateKey(key));

  const [duration, setDuration] = useState<number>(durations.includes(30) ? 30 : durations[0]);
  const [date, setDate] = useState<string | undefined>(() => days.find(isWorkingDay));
  const [slots, setSlots] = useState<Slots>({ state: "loading" });
  const [start, setStart] = useState<string | null>(null);

  const { onSubmit, pending, fieldError } = useActionForm(requestAppointment);

  useEffect(() => {
    if (!date) return;
    let ignore = false;
    setSlots({ state: "loading" });
    setStart(null);

    getBookableSlots({ consultantId: consultant.id, date, durationMinutes: duration }).then((res) => {
      if (ignore) return;
      setSlots(res.ok ? { state: "ready", items: res.data } : { state: "error", message: res.error.message });
    });

    return () => {
      ignore = true;
    };
  }, [consultant.id, date, duration]);

  const grouped = useMemo(() => {
    if (slots.state !== "ready") return [];
    const groups = new Map<string, { start: string; available: boolean }[]>();
    for (const s of slots.items) {
      const key = partOfDay(s.start, viewerTimeZone);
      groups.set(key, [...(groups.get(key) ?? []), s]);
    }
    return [...groups.entries()];
  }, [slots, viewerTimeZone]);

  const sameZone = consultant.timezone === viewerTimeZone;
  const price = priceFor(rate, duration);

  return (
    <form onSubmit={onSubmit} className="flex flex-col" noValidate>
      <input type="hidden" name="consultantId" value={consultant.id} />
      <input type="hidden" name="durationMinutes" value={duration} />
      <input type="hidden" name="start" value={start ?? ""} />
      <input type="hidden" name="mode" value={mode} />

      {/* Mode */}
      <fieldset className="min-w-0 border-b border-line px-4 py-5 sm:px-5">
        <legend className="mb-3 text-[13px] font-medium">How would you like to talk?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "CHAT", label: "Chat", icon: MessageSquare, rate: consultant.chatRate, note: "In-app, real time" },
              { value: "CALL", label: "Call", icon: Phone, rate: consultant.callRate, note: "Video link by email" },
            ] as const
          ).map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={mode === m.value}
              onClick={() => setMode(m.value)}
              className={cn(
                "flex flex-col items-start gap-1 rounded-[var(--radius-md)] border p-3 text-left transition-colors",
                mode === m.value ? "border-accent bg-accent-soft" : "border-line-strong bg-surface hover:border-ink-3",
              )}
            >
              <span className="flex items-center gap-2 text-[14px] font-medium">
                <m.icon className={cn("size-4", mode === m.value ? "text-accent" : "text-ink-3")} /> {m.label}
              </span>
              <span className="text-[13px] tabular text-accent-strong">{formatMoney(m.rate)}/min</span>
              <span className="text-[11.5px] text-ink-3">{m.note}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {/* Duration */}
      <fieldset className="min-w-0 border-b border-line px-4 py-5 sm:px-5">
        <legend className="mb-3 text-[13px] font-medium">Session length</legend>
        <div className="grid grid-cols-5 gap-1 rounded-[var(--radius-md)] bg-sunken p-1">
          {durations.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDuration(d)}
              aria-pressed={duration === d}
              className={cn(
                "flex flex-col items-center rounded-[var(--radius-sm)] py-1.5 text-[13px] transition-colors",
                duration === d ? "bg-primary font-medium text-on-primary" : "text-ink-2 hover:text-ink",
              )}
            >
              {d}m
              <span className={cn("text-[10.5px] tabular", duration === d ? "text-on-primary/80" : "text-ink-3")}>
                {formatMoney(priceFor(rate, d))}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      {/* Date */}
      <fieldset className="min-w-0 border-b border-line py-5">
        <legend className="mb-3 px-5 text-[13px] font-medium">Date</legend>
        <div className="flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:thin]">
          {days.map((key) => {
            const l = dayLabel(key);
            const working = isWorkingDay(key);
            const active = key === date;
            return (
              <button
                key={key}
                type="button"
                disabled={!working}
                onClick={() => setDate(key)}
                aria-pressed={active}
                aria-label={`${l.weekday} ${l.day} ${l.month}${working ? "" : ", unavailable"}`}
                className={cn(
                  "flex w-[52px] shrink-0 flex-col items-center rounded-[var(--radius-md)] border py-2 transition-colors",
                  active
                    ? "border-transparent bg-accent text-on-accent"
                    : working
                      ? "border-line-strong bg-surface hover:border-ink-3"
                      : "cursor-not-allowed border-transparent text-ink-3/60",
                )}
              >
                <span className={cn("text-[11px]", active ? "text-on-accent/70" : "text-ink-3")}>{l.weekday}</span>
                <span className="text-[17px] font-semibold leading-tight tabular">{l.day}</span>
                <span className={cn("text-[10.5px]", active ? "text-on-accent/70" : "text-ink-3")}>{l.month}</span>
              </button>
            );
          })}
        </div>
        {!sameZone ? (
          <p className="mt-2 px-5 text-[12px] text-ink-3">Dates follow {consultant.name.split(" ")[0]}&apos;s calendar ({consultant.timezone}).</p>
        ) : null}
      </fieldset>

      {/* Time */}
      <fieldset className="min-w-0 border-b border-line px-5 py-5">
        <legend className="mb-1 text-[13px] font-medium">Time</legend>
        <p className="mb-3 text-[12px] text-ink-3">Shown in your timezone · {viewerTimeZone.replace(/_/g, " ")}</p>

        {!date ? (
          <p className="text-[13px] text-ink-2">No working days in the next {daysAhead} days.</p>
        ) : slots.state === "loading" ? (
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: 9 }, (_, i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </div>
        ) : slots.state === "error" ? (
          <Alert tone="danger">{slots.message}</Alert>
        ) : slots.items.every((s) => !s.available) ? (
          <p className="rounded-[var(--radius-md)] bg-sunken px-3 py-4 text-center text-[13px] text-ink-2">
            Fully booked this day. Try another date.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {grouped.map(([label, items]) => (
              <div key={label}>
                <p className="mb-1.5 text-[12px] font-medium text-ink-3">{label}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {items.map((s) => (
                    <button
                      key={s.start}
                      type="button"
                      disabled={!s.available}
                      onClick={() => setStart(s.start)}
                      aria-pressed={start === s.start}
                      className={cn(
                        "h-9 rounded-[var(--radius-md)] border text-[13px] tabular transition-colors",
                        start === s.start
                          ? "border-transparent bg-accent font-medium text-on-accent"
                          : s.available
                            ? "border-line-strong bg-surface hover:border-ink"
                            : "cursor-not-allowed border-transparent bg-sunken text-ink-3 line-through decoration-ink-3/40",
                      )}
                    >
                      {formatTime(new Date(s.start), viewerTimeZone)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        {fieldError("start") ? <p className="mt-2 text-[12.5px] text-danger">{fieldError("start")}</p> : null}
      </fieldset>

      {/* Topic */}
      <div className="flex flex-col gap-4 px-5 py-5">
        <Field label="What would you like to discuss?" error={fieldError("topic")}>
          {(p) => <Input {...p} name="topic" placeholder="e.g. Handling a difficult manager" maxLength={120} required />}
        </Field>
        <Field label="Anything they should know beforehand?" hint="Optional. Context helps them prepare." error={fieldError("details")}>
          {(p) => <Textarea {...p} name="details" rows={3} maxLength={2000} />}
        </Field>
      </div>

      <div className="sticky bottom-[calc(68px+env(safe-area-inset-bottom))] flex items-center justify-between gap-4 rounded-b-[var(--radius-lg)] border-t border-line bg-surface px-4 py-4 sm:px-5 md:bottom-0">
        <div>
          <p className="text-[17px] font-semibold tabular">{formatMoney(price)}</p>
          <p className="text-[12px] text-ink-3">
            {duration} min {mode === "CHAT" ? "chat" : "call"} · {formatMoney(rate)}/min
          </p>
          {price > 0 ? (
            <p className="text-[12px] text-ink-3">
              Plus ₹0.01–₹0.99 to identify your UPI payment. No other fees.
            </p>
          ) : null}
        </div>
        <Button type="submit" size="lg" disabled={!start || pending}>
          {pending ? "Opening checkout…" : price > 0 ? `Pay ${formatMoney(price)} with UPI` : mode === "CHAT" ? "Request chat" : "Request call"}
        </Button>
      </div>
    </form>
  );
}
