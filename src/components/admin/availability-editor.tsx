"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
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

// Monday-first for editing; matches how people think about a work week.
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function AvailabilityEditor({
  consultantId,
  timeZone,
  initial,
}: {
  consultantId: string;
  timeZone: string;
  initial: AvailabilityWindow[];
}) {
  const [days, setDays] = useState<Record<number, Row[]>>(() => {
    const map: Record<number, Row[]> = {};
    for (let d = 0; d < 7; d++) {
      map[d] = initial
        .filter((w) => w.weekday === d)
        .map((w) => ({ key: crypto.randomUUID(), start: toHHMM(w.startMinute), end: toHHMM(w.endMinute) }));
    }
    return map;
  });

  const { onSubmit, pending, result } = useActionForm(saveAvailability);
  const dayErrors = result && !result.ok ? result.error.fieldErrors ?? {} : {};

  const windows: AvailabilityWindow[] = Object.entries(days).flatMap(([weekday, rows]) =>
    rows
      .filter((r) => r.start && r.end)
      .map((r) => ({ weekday: Number(weekday), startMinute: toMinutes(r.start), endMinute: r.end === "00:00" ? 1440 : toMinutes(r.end) })),
  );

  const update = (day: number, fn: (rows: Row[]) => Row[]) => setDays((d) => ({ ...d, [day]: fn(d[day]) }));

  const copyToWeekdays = (from: number) =>
    setDays((d) => {
      const next = { ...d };
      for (const day of [1, 2, 3, 4, 5]) {
        if (day !== from) next[day] = d[from].map((r) => ({ ...r, key: crypto.randomUUID() }));
      }
      return next;
    });

  return (
    <form onSubmit={onSubmit} className="flex flex-col">
      <input type="hidden" name="consultantId" value={consultantId} />
      <input type="hidden" name="windows" value={JSON.stringify(windows)} />

      <p className="px-5 pt-4 text-[12.5px] text-ink-3">All times in {timeZone.replace(/_/g, " ")}.</p>

      <ul className="divide-y divide-line">
        {ORDER.map((day) => {
          const rows = days[day];
          const active = rows.length > 0;
          const error = dayErrors[WEEKDAYS[day]]?.[0];
          return (
            <li key={day} className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-start">
              <label className="flex w-36 shrink-0 cursor-pointer items-center gap-2.5 pt-1.5 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--color-accent)]"
                  checked={active}
                  onChange={(e) => update(day, () => (e.target.checked ? [{ key: crypto.randomUUID(), start: "10:00", end: "18:00" }] : []))}
                />
                <span className={cn(active ? "font-medium" : "text-ink-3")}>{WEEKDAYS[day]}</span>
              </label>

              <div className="flex flex-1 flex-col gap-2">
                {active ? (
                  rows.map((row, i) => (
                    <div key={row.key} className="flex items-center gap-2">
                      <input
                        type="time"
                        step={1800}
                        value={row.start}
                        aria-label={`${WEEKDAYS[day]} start`}
                        onChange={(e) => update(day, (rs) => rs.map((r) => (r.key === row.key ? { ...r, start: e.target.value } : r)))}
                        className="h-8 w-[112px] rounded-[var(--radius-md)] border border-line-strong bg-surface px-2 text-[13px] tabular focus:border-ink focus:outline-none"
                      />
                      <span className="text-ink-3">–</span>
                      <input
                        type="time"
                        step={1800}
                        value={row.end}
                        aria-label={`${WEEKDAYS[day]} end`}
                        onChange={(e) => update(day, (rs) => rs.map((r) => (r.key === row.key ? { ...r, end: e.target.value } : r)))}
                        className="h-8 w-[112px] rounded-[var(--radius-md)] border border-line-strong bg-surface px-2 text-[13px] tabular focus:border-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Remove range"
                        onClick={() => update(day, (rs) => rs.filter((r) => r.key !== row.key))}
                        className="grid size-8 place-items-center rounded-[var(--radius-md)] text-ink-3 hover:bg-sunken hover:text-ink"
                      >
                        <X className="size-3.5" />
                      </button>
                      {i === 0 ? (
                        <button
                          type="button"
                          aria-label="Add another range"
                          onClick={() => update(day, (rs) => [...rs, { key: crypto.randomUUID(), start: "", end: "" }])}
                          className="grid size-8 place-items-center rounded-[var(--radius-md)] text-ink-3 hover:bg-sunken hover:text-ink"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      ) : null}
                      {i === 0 && day >= 1 && day <= 5 ? (
                        <button type="button" onClick={() => copyToWeekdays(day)} className="ml-1 hidden text-[12px] text-ink-3 hover:text-ink sm:inline">
                          Copy to weekdays
                        </button>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <p className="pt-1.5 text-[13px] text-ink-3">Unavailable</p>
                )}
                {error ? <p className="text-[12.5px] text-danger">{error}</p> : null}
              </div>
            </li>
          );
        })}
      </ul>

      {result && !result.ok && !Object.keys(dayErrors).length ? (
        <Alert tone="danger" className="mx-5 mb-4">{result.error.message}</Alert>
      ) : null}

      <div className="flex items-center justify-between border-t border-line px-5 py-3">
        <p className="text-[12.5px] text-ink-3">Existing confirmed sessions aren&apos;t affected.</p>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save hours"}
        </Button>
      </div>
    </form>
  );
}
