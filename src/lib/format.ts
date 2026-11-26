/**
 * Presentation formatting. Always pass the viewer's timezone explicitly:
 * server components render on a machine whose zone is not the user's.
 */

const cache = new Map<string, Intl.DateTimeFormat>();

function fmt(timeZone: string, options: Intl.DateTimeFormatOptions) {
  const key = timeZone + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-IN", { timeZone, ...options });
    cache.set(key, f);
  }
  return f;
}

export const formatDate = (d: Date, tz: string) =>
  fmt(tz, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(d);

export const formatDayMonth = (d: Date, tz: string) => fmt(tz, { day: "numeric", month: "short" }).format(d);

export const formatTime = (d: Date, tz: string) =>
  fmt(tz, { hour: "numeric", minute: "2-digit", hour12: true }).format(d).toUpperCase();

export const formatDateTime = (d: Date, tz: string) => `${formatDate(d, tz)} · ${formatTime(d, tz)}`;

export const formatTimeRange = (start: Date, end: Date, tz: string) => `${formatTime(start, tz)} – ${formatTime(end, tz)}`;

export function formatMoney(minor: number, currency = "INR") {
  const rupees = minor / 100;
  const whole = Number.isInteger(rupees);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(rupees);
}

export function formatMinuteOfDay(minute: number) {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  const suffix = h >= 12 && h < 24 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatRelative(d: Date, now = new Date()) {
  const diff = (d.getTime() - now.getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, seconds] of steps) {
    if (Math.abs(diff) >= seconds) return rtf.format(Math.round(diff / seconds), unit);
  }
  return "just now";
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}
