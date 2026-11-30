"use client";

import { useEffect, useState } from "react";

function label(ms: number, endMs: number, now: number) {
  if (now >= endMs) return "Session ended";
  if (ms <= 0) return "Happening now";
  const mins = Math.ceil(ms / 60_000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `Starts in ${d}d ${h}h`;
  if (h > 0) return `Starts in ${h}h ${m}m`;
  return `Starts in ${m} min`;
}

/** Live "Starts in …" line. Renders nothing until mounted, so server and client markup agree. */
export function Countdown({ start, end, className }: { start: string; end: string; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  if (now === null) return <span className={className}>&nbsp;</span>;
  const s = Date.parse(start);
  return <span className={className}>{label(s - now, Date.parse(end), now)}</span>;
}
