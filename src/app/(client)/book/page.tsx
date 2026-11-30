import type { Metadata } from "next";
import { CalendarClock, LockKeyhole, RotateCcw } from "lucide-react";
import { BookingForm } from "@/components/booking/booking-form";
import { ButtonLink } from "@/components/ui/button";
import { formatMinuteOfDay } from "@/lib/format";
import { BookingPolicy } from "@/modules/appointments/domain/policy";
import { isMentorshipCategory } from "@/modules/consultants/domain/consultant";
import { WEEKDAYS } from "@/modules/consultants/domain/weekly-schedule";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Book a session" };

/**
 * Clients book with the one mentor. Emergency: talk now, at the emergency rate.
 * Standard: offer up to three times from a month calendar; the mentor confirms one.
 */
export default async function BookPage({ searchParams }: { searchParams: Promise<{ mode?: string; topic?: string; kind?: string }> }) {
  const actor = await requirePortal("USER");
  const [{ mode, topic, kind }, practice] = await Promise.all([searchParams, container().practice.repo.get()]);
  const workingDays = [...new Set(practice.availability.map((w) => w.weekday))];
  const open = practice.isActive && workingDays.length > 0;

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-3 pb-6 sm:gap-6 lg:pb-0">
      <header className="relative">
        <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-gold-ink sm:text-[13px]">
          <span aria-hidden className="h-px w-6 bg-gold" /> Book a session
        </span>
        <h1 className="mt-1 font-display text-[26px] font-medium leading-[1.08] sm:text-[36px]">
          Talk to your mentor, <em className="italic text-gold-ink">your way</em>
        </h1>
        <p className="mt-1.5 max-w-2xl text-[13.5px] leading-snug text-ink-2 sm:mt-2 sm:text-[15px] sm:leading-relaxed">
          Need someone right now? Choose Emergency. Planning ahead? Offer a few times that suit you and your mentor confirms one.
        </p>
        <ul className="mt-3 hidden flex-wrap gap-2 sm:flex">
          {[
            { icon: LockKeyhole, label: "Private, one-to-one" },
            { icon: RotateCcw, label: "Full refund if not accepted" },
            { icon: CalendarClock, label: `Book up to ${BookingPolicy.horizonDays} days ahead` },
          ].map((f) => (
            <li key={f.label} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-2">
              <f.icon className="size-3.5 text-accent" /> {f.label}
            </li>
          ))}
        </ul>
      </header>

      {open ? (
        <BookingForm
          practice={{
            timezone: practice.timezone,
            chatRate: practice.chatRate,
            callRate: practice.callRate,
            emergencyChatRate: practice.emergencyChatRate,
            emergencyCallRate: practice.emergencyCallRate,
            workingDays,
          }}
          viewerTimeZone={actor.timezone}
          initialMode={mode === "CALL" ? "CALL" : "CHAT"}
          initialKind={kind === "EMERGENCY" ? "EMERGENCY" : "STANDARD"}
          initialTopic={isMentorshipCategory(topic) ? topic : undefined}
          durations={BookingPolicy.durations}
          horizonDays={BookingPolicy.horizonDays}
          minLeadMinutes={BookingPolicy.minLeadMinutes}
          maxSlots={BookingPolicy.maxPreferredSlots}
        />
      ) : (
        <div className="flex flex-col items-center rounded-[28px] border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-gold-soft text-gold-ink">
            <CalendarClock className="size-7" />
          </span>
          <p className="mt-4 font-display text-[24px] font-medium">Bookings are closed right now</p>
          <p className="mt-2 max-w-sm text-[14px] text-ink-2">Please check back soon. Your existing sessions are not affected.</p>
          <ButtonLink href="/appointments" variant="secondary" className="mt-5 rounded-full">
            My sessions
          </ButtonLink>
        </div>
      )}

      {open ? (
        <section className="rounded-[18px] border border-line bg-surface/70 p-3 sm:rounded-[20px] sm:p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[17px] font-medium">Your mentor&apos;s usual hours</h2>
            <p className="text-[12.5px] text-ink-3">{practice.timezone.replace(/_/g, " ")}</p>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
            {WEEKDAYS.map((day, i) => {
              const windows = practice.availability.filter((w) => w.weekday === i);
              return (
                <li
                  key={day}
                  className={
                    windows.length
                      ? "rounded-[12px] border border-gold/25 bg-gold-soft/40 px-2.5 py-2"
                      : "rounded-[12px] border border-line bg-sunken/60 px-2.5 py-2 opacity-70"
                  }
                >
                  <p className="text-[13px] font-semibold">{day.slice(0, 3)}</p>
                  <p className="mt-1 text-[12px] leading-snug text-ink-2 tabular">
                    {windows.length ? windows.map((w) => `${formatMinuteOfDay(w.startMinute)}–${formatMinuteOfDay(w.endMinute)}`).join(", ") : "Closed"}
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[12.5px] text-ink-3">A guide only: you can offer any time you like, and Emergency works around the clock.</p>
        </section>
      ) : null}
    </div>
  );
}
