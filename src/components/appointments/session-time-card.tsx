import { CalendarDays, Clock } from "lucide-react";
import { cn } from "@/lib/cn";
import { dateKeyInZone, minuteOfDayInZone } from "@/core/time/zoned";
import { formatDate, formatTimeRange } from "@/lib/format";
import { Countdown } from "./countdown";

const WEEK = ["S", "M", "T", "W", "T", "F", "S"];

/** The month of `start` (in `timeZone`) with its day marked. */
function MiniMonth({ start, timeZone }: { start: Date; timeZone: string }) {
  const key = dateKeyInZone(start, timeZone);
  const [y, m, d] = key.split("-").map(Number);
  const firstDow = new Date(Date.UTC(y, m - 1, 1, 12)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
  const cells: (number | null)[] = [...Array.from({ length: firstDow }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const month = new Date(Date.UTC(y, m - 1, 1, 12)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="rounded-[20px] bg-[#fbfaf6] p-3.5 text-ink shadow-[0_18px_30px_-18px_rgb(0_0_0/0.6)] sm:p-4">
      <p className="mb-2 flex items-center justify-between font-display text-[15px] font-medium">
        {month} <CalendarDays className="size-4 text-gold-ink" />
      </p>
      <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-ink-3">
        {WEEK.map((w, i) => (
          <span key={i} className="py-1">
            {w}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[11.5px] tabular">
        {cells.map((n, i) => (
          <span
            key={i}
            className={cn(
              "grid aspect-square place-items-center rounded-[8px]",
              n === d ? "bg-[linear-gradient(160deg,#2a5a33,#12301b)] font-bold text-white ring-2 ring-gold" : n ? "text-ink-2" : "",
            )}
          >
            {n ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/** An analog clock face set to `start` (in `timeZone`). */
function ClockFace({ start, timeZone }: { start: Date; timeZone: string }) {
  const minute = minuteOfDayInZone(start, timeZone);
  const h = (minute / 60) % 12;
  const m = minute % 60;
  const hourAngle = h * 30 + m * 0.5;
  const minuteAngle = m * 6;

  return (
    <svg viewBox="0 0 120 120" className="size-full" role="img" aria-label="Session start time">
      <defs>
        <radialGradient id="cf-face" cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#fffdf7" />
          <stop offset="1" stopColor="#ece5d3" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="57" fill="#c3a165" />
      <circle cx="60" cy="60" r="53" fill="url(#cf-face)" />
      {Array.from({ length: 60 }, (_, i) => {
        const major = i % 5 === 0;
        return (
          <line
            key={i}
            x1="60"
            y1={major ? 12 : 13.5}
            x2="60"
            y2={major ? 19 : 16}
            stroke={major ? "#16201a" : "#a59a82"}
            strokeWidth={major ? 2 : 0.8}
            strokeLinecap="round"
            transform={`rotate(${i * 6} 60 60)`}
          />
        );
      })}
      <line x1="60" y1="60" x2="60" y2="33" stroke="#173a20" strokeWidth="4.5" strokeLinecap="round" transform={`rotate(${hourAngle} 60 60)`} />
      <line x1="60" y1="66" x2="60" y2="22" stroke="#2a5a33" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${minuteAngle} 60 60)`} />
      <circle cx="60" cy="60" r="4" fill="#c3a165" stroke="#173a20" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Confirmed session time, shown the way people read appointments: a calendar
 * page with the day marked and a clock set to the start, plus a live countdown.
 */
export function SessionTimeCard({
  start,
  end,
  timeZone,
  label,
  emergency,
}: {
  start: Date;
  end: Date;
  timeZone: string;
  label: string;
  emergency?: boolean;
}) {
  return (
    <section
      className={cn(
        "gold-edge relative isolate overflow-hidden rounded-[28px] p-5 text-white shadow-[var(--shadow-pop)] sm:p-7",
        emergency ? "bg-[linear-gradient(150deg,#7c1d14,#b13626)]" : "bg-banner",
      )}
    >
      <span aria-hidden className="grain absolute inset-0 -z-10" />
      <span aria-hidden className="absolute -right-16 -top-16 -z-10 size-56 rounded-full border border-white/10" />
      <span aria-hidden className="absolute -right-4 -top-4 -z-10 size-32 rounded-full border border-white/10" />

      <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-7">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/30 bg-white/5 px-3 py-1 text-[12px] font-medium text-gold-light">
            <span aria-hidden className="size-1.5 rounded-full bg-gold-light" /> {label}
          </span>
          <p className="mt-4 font-display text-[30px] font-medium leading-[1.05] sm:text-[40px]">{formatDate(start, timeZone)}</p>
          <p className="mt-2 flex items-center gap-2 text-[16px] text-white/85 tabular sm:text-[18px]">
            <Clock className="size-4 text-gold-light" /> {formatTimeRange(start, end, timeZone)}
          </p>
          <Countdown
            start={start.toISOString()}
            end={end.toISOString()}
            className="mt-4 inline-flex rounded-full bg-[#fbfaf6] px-3.5 py-1.5 text-[13px] font-semibold text-[#173a20]"
          />
          <p className="mt-3 text-[12px] text-white/60">{timeZone.replace(/_/g, " ")}</p>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_112px] items-center gap-4 sm:w-[340px] sm:grid-cols-[1fr_120px]">
          <MiniMonth start={start} timeZone={timeZone} />
          <div className="aspect-square drop-shadow-[0_14px_20px_rgb(0_0_0/0.45)]">
            <ClockFace start={start} timeZone={timeZone} />
          </div>
        </div>
      </div>
    </section>
  );
}
