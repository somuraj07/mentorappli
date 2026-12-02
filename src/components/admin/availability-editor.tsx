"use client";

import { CalendarRange, Copy, Eraser, Plus, Save, Sun, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/form-controls";
import { Alert } from "@/components/ui/primitives";
import { useActionForm } from "@/components/ui/use-action-form";
import { cn } from "@/lib/cn";
import { WEEKDAYS, type AvailabilityWindow } from "@/modules/consultants/domain/weekly-schedule";
import { saveAvailability } from "@/modules/consultants/presentation/actions";

type Row = { key: string; start: string; end: string };

const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const toMinutes = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
};
const endMinutes = (v: string) => (v === "00:00" ? 1440 : toMinutes(v));

// Monday-first for editing; matches how people think about a work week.
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_SET = [1, 2, 3, 4, 5];

const range = (start: string, end: string): Row => ({ key: crypto.randomUUID(), start, end });

const timeInput =
  "h-10 w-full min-w-0 rounded-[12px] border border-line-strong bg-paper px-3 text-[14px] tabular text-ink transition-[border-color,box-shadow] hover:border-ink-3 focus:border-accent-strong focus:shadow-[0_0_0_4px_rgb(47_107_58/0.12)] focus:outline-none sm:w-[118px]";
const iconBtn =
  "grid size-10 shrink-0 place-items-center rounded-[12px] text-ink-3 transition-colors hover:bg-sunken hover:text-ink";

/** A 24-hour strip with the day's open ranges filled in. */
function DayStrip({ rows }: { rows: Row[] }) {
  return (
    <div aria-hidden className="relative h-1.5 overflow-hidden rounded-full bg-sunken">
      {[6, 12, 18].map((h) => (
        <span key={h} className="absolute inset-y-0 w-px bg-line-strong/70" style={{ left: `${(h / 24) * 100}%` }} />
      ))}
      {rows
        .filter((r) => r.start && r.end && endMinutes(r.end) > toMinutes(r.start))
        .map((r) => (
          <span
            key={r.key}
            className="absolute inset-y-0 rounded-full bg-accent transition-[left,width] duration-500 ease-[var(--ease-out-soft)]"
            style={{ left: `${(toMinutes(r.start) / 1440) * 100}%`, width: `${((endMinutes(r.end) - toMinutes(r.start)) / 1440) * 100}%` }}
          />
        ))}
    </div>
  );
}

export function AvailabilityEditor({ timeZone, initial }: { timeZone: string; initial: AvailabilityWindow[] }) {
  const [days, setDays] = useState<Record<number, Row[]>>(() => {
    const map: Record<number, Row[]> = {};
    for (let d = 0; d < 7; d++) {
      map[d] = initial.filter((w) => w.weekday === d).map((w) => range(toHHMM(w.startMinute), toHHMM(w.endMinute % 1440)));
    }
    return map;
  });
  const [dirty, setDirty] = useState(false);

  const { onSubmit, pending, result } = useActionForm(saveAvailability, { onSuccess: () => setDirty(false) });
  const dayErrors = result && !result.ok ? result.error.fieldErrors ?? {} : {};

  const windows: AvailabilityWindow[] = Object.entries(days).flatMap(([weekday, rows]) =>
    rows
      .filter((r) => r.start && r.end)
      .map((r) => ({ weekday: Number(weekday), startMinute: toMinutes(r.start), endMinute: endMinutes(r.end) })),
  );
  const weeklyMinutes = windows.reduce((sum, w) => sum + Math.max(0, w.endMinute - w.startMinute), 0);
  const openDays = ORDER.filter((d) => days[d].length > 0).length;

  const change = (fn: (d: Record<number, Row[]>) => Record<number, Row[]>) => {
    setDays(fn);
    setDirty(true);
  };
  const update = (day: number, fn: (rows: Row[]) => Row[]) => change((d) => ({ ...d, [day]: fn(d[day]) }));

  const copyToWeekdays = (from: number) =>
    change((d) => {
      const next = { ...d };
      for (const day of WEEKDAY_SET) if (day !== from) next[day] = d[from].map((r) => ({ ...r, key: crypto.randomUUID() }));
      return next;
    });

  const preset = (which: "weekdays" | "everyday" | "clear") =>
    change(() => {
      const next: Record<number, Row[]> = {};
      for (let d = 0; d < 7; d++) {
        if (which === "clear") next[d] = [];
        else if (which === "everyday") next[d] = [range("09:00", "21:00")];
        else next[d] = WEEKDAY_SET.includes(d) ? [range("10:00", "18:00")] : [];
      }
      return next;
    });

  const presets = [
    { key: "weekdays" as const, label: "Weekdays 10–6", icon: CalendarRange },
    { key: "everyday" as const, label: "Every day 9–9", icon: Sun },
    { key: "clear" as const, label: "Clear all", icon: Eraser },
  ];

  return (
    <form onSubmit={onSubmit} className="flex flex-col">
      <input type="hidden" name="windows" value={JSON.stringify(windows)} />

      {/* Summary and quick presets */}
      <div className="flex flex-col gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="font-display text-[28px] leading-none text-ink tabular">
            {Math.round((weeklyMinutes / 60) * 10) / 10}
            <span className="ml-1 font-sans text-[13px] text-ink-3">hours a week</span>
          </p>
          <p className="text-[12.5px] text-ink-3">
            {openDays} {openDays === 1 ? "day" : "days"} open · times in {timeZone.replace(/_/g, " ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => preset(p.key)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12.5px] font-medium text-ink-2 transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-strong active:scale-[0.97]"
            >
              <p.icon className="size-3.5" strokeWidth={1.75} />
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-4 flex flex-col gap-2 px-3 sm:px-4">
        {ORDER.map((day) => {
          const rows = days[day];
          const active = rows.length > 0;
          const error = dayErrors[WEEKDAYS[day]]?.[0];
          return (
            <li
              key={day}
              className={cn(
                "rounded-[16px] border p-3 transition-colors duration-300 sm:p-4",
                active ? "border-line bg-surface" : "border-transparent bg-paper/60",
                error && "border-danger/40",
              )}
            >
              <div className="flex items-center gap-3">
                <Switch
                  size="sm"
                  checked={active}
                  aria-label={`${WEEKDAYS[day]} open`}
                  onChange={(e) => update(day, () => (e.target.checked ? [range("10:00", "18:00")] : []))}
                />
                <span className={cn("w-24 text-[14px]", active ? "font-semibold text-ink" : "text-ink-3")}>{WEEKDAYS[day]}</span>
                <div className="min-w-0 flex-1">{active ? <DayStrip rows={rows} /> : <p className="text-[12.5px] text-ink-3">Closed</p>}</div>
              </div>

              {active ? (
                <div className="mt-3 flex flex-col gap-2 sm:pl-[52px]">
                  {rows.map((row, i) => (
                    <div key={row.key} className="flex animate-rise items-center gap-2">
                      <input
                        type="time"
                        step={1800}
                        value={row.start}
                        aria-label={`${WEEKDAYS[day]} start`}
                        onChange={(e) => update(day, (rs) => rs.map((r) => (r.key === row.key ? { ...r, start: e.target.value } : r)))}
                        className={timeInput}
                      />
                      <span className="text-[12.5px] text-ink-3">to</span>
                      <input
                        type="time"
                        step={1800}
                        value={row.end}
                        aria-label={`${WEEKDAYS[day]} end`}
                        onChange={(e) => update(day, (rs) => rs.map((r) => (r.key === row.key ? { ...r, end: e.target.value } : r)))}
                        className={timeInput}
                      />
                      <button type="button" aria-label="Remove these hours" title="Remove" onClick={() => update(day, (rs) => rs.filter((r) => r.key !== row.key))} className={iconBtn}>
                        <X className="size-4" />
                      </button>
                      {i === 0 ? (
                        <button
                          type="button"
                          aria-label="Add a break or second range"
                          title="Add hours"
                          onClick={() => update(day, (rs) => [...rs, range("", "")])}
                          className={iconBtn}
                        >
                          <Plus className="size-4" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                  {WEEKDAY_SET.includes(day) ? (
                    <button
                      type="button"
                      onClick={() => copyToWeekdays(day)}
                      className="inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-[12px] font-medium text-ink-3 transition-colors hover:bg-accent-soft hover:text-accent-strong"
                    >
                      <Copy className="size-3.5" /> Copy to all weekdays
                    </button>
                  ) : null}
                </div>
              ) : null}
              {error ? <p className="mt-2 text-[12.5px] text-danger sm:pl-[52px]">{error}</p> : null}
            </li>
          );
        })}
      </ul>

      {result && !result.ok && !Object.keys(dayErrors).length ? (
        <Alert tone="danger" className="mx-4 mt-3 sm:mx-6">
          {result.error.message}
        </Alert>
      ) : null}

      <div className="sticky bottom-[calc(var(--bar-space,0rem)+12px)] z-10 m-3 flex items-center justify-between gap-3 rounded-[16px] border border-line bg-surface/95 px-4 py-3 shadow-[var(--shadow-card)] backdrop-blur sm:m-4 lg:bottom-3">
        <p className="flex items-center gap-2 text-[12.5px] text-ink-3">
          <span className={cn("size-1.5 shrink-0 rounded-full transition-colors", dirty ? "bg-gold" : "bg-success")} />
          {dirty ? "Unsaved changes" : "Confirmed sessions aren't affected"}
        </p>
        <Button type="submit" disabled={pending}>
          <Save />
          {pending ? "Saving…" : "Save hours"}
        </Button>
      </div>
    </form>
  );
}
