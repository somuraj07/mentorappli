import type { Metadata } from "next";
import { CalendarCheck, CalendarClock, CalendarPlus, History, Siren, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { AppointmentRow } from "@/components/appointments/appointment-row";
import { cn } from "@/lib/cn";
import type { ClientScope } from "@/modules/appointments/application/ports";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "My sessions" };

const TABS: { scope: ClientScope; label: string; short: string; icon: LucideIcon; empty: string }[] = [
  { scope: "upcoming", label: "Upcoming", short: "Upcoming", icon: CalendarCheck, empty: "Confirmed sessions appear here with their chat room or meeting link." },
  { scope: "pending", label: "Awaiting confirmation", short: "Awaiting", icon: CalendarClock, empty: "You have no open requests." },
  { scope: "past", label: "Past", short: "Past", icon: History, empty: "Completed, declined and cancelled sessions end up here." },
];

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const actor = await requirePortal("USER");
  const { tab } = await searchParams;
  const scope: ClientScope = TABS.some((t) => t.scope === tab) ? (tab as ClientScope) : "upcoming";

  const { queries } = container().appointments;
  const [items, counts] = await Promise.all([queries.listForClient(actor.id, scope), queries.countsForClient(actor.id)]);
  const current = TABS.find((t) => t.scope === scope)!;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 sm:gap-5">
      <header className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-gold-ink">
            <span aria-hidden className="h-px w-6 bg-gold" /> Your mentoring
          </span>
          <h1 className="mt-1 font-display text-[28px] font-medium leading-tight sm:text-[36px]">
            My <em className="italic text-gold-ink">sessions</em>
          </h1>
        </div>
        <Link
          href="/book"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[linear-gradient(160deg,#2a5a33,#12301b)] px-4 text-[13.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgb(15_40_20/0.7)] hover:brightness-110 sm:h-11 sm:px-5"
        >
          <CalendarPlus className="size-4" /> Book
        </Link>
      </header>

      {/* Tabs as stat cards */}
      <nav aria-label="Sessions" className="grid grid-cols-3 gap-2 sm:gap-3">
        {TABS.map((t) => {
          const on = t.scope === scope;
          return (
            <Link
              key={t.scope}
              href={`/appointments?tab=${t.scope}`}
              aria-current={on ? "page" : undefined}
              className={cn(
                "relative isolate flex flex-col overflow-hidden rounded-[18px] border p-3 transition-all sm:p-4",
                on ? "bg-banner gold-edge border-transparent text-white shadow-[0_14px_28px_-16px_rgb(15_40_20/0.8)]" : "border-line bg-surface hover:border-gold/40",
              )}
            >
              {on ? <span aria-hidden className="absolute -right-8 -top-8 -z-10 size-24 rounded-full border border-white/10" /> : null}
              <span className="flex items-center justify-between">
                <t.icon className={cn("size-4 sm:size-5", on ? "text-gold-light" : "text-accent")} />
                <span className={cn("font-display text-[24px] font-medium leading-none tabular sm:text-[30px]", on ? "text-white" : "text-ink")}>{counts[t.scope]}</span>
              </span>
              <span className={cn("mt-2 truncate text-[12px] font-semibold sm:text-[13px]", on ? "text-white/85" : "text-ink-2")}>
                <span className="sm:hidden">{t.short}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      {items.length ? (
        <ul className="flex flex-col gap-2 sm:gap-2.5">
          {items.map((a) => (
            <li key={a.id}>
              <AppointmentRow appointment={a} timeZone={actor.timezone} variant="card" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center rounded-[22px] border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-gold-soft text-gold-ink">
            <current.icon className="size-6" />
          </span>
          <p className="mt-3 font-display text-[19px] font-medium">No {current.label.toLowerCase()} sessions</p>
          <p className="mt-1 max-w-xs text-[13px] text-ink-3">{current.empty}</p>
          {scope !== "past" ? (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/book" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-[13.5px] font-semibold text-on-primary hover:bg-accent-deep">
                <CalendarPlus className="size-4" /> Book a session
              </Link>
              <Link
                href="/book?kind=EMERGENCY"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-danger/30 bg-danger-soft px-4 text-[13.5px] font-semibold text-danger hover:bg-danger-soft/70"
              >
                <Siren className="size-4" /> Talk now
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
