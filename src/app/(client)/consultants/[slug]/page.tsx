import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { CategoryIcon, GROUP_LABEL, topicGroup } from "@/components/consultants/category-icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BookingForm } from "@/components/booking/booking-form";
import { Avatar, Card } from "@/components/ui/primitives";
import { formatMinuteOfDay, formatMoney } from "@/lib/format";
import { BookingPolicy } from "@/modules/appointments/domain/policy";
import { WEEKDAYS } from "@/modules/consultants/domain/weekly-schedule";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

const load = cache((slug: string) => container().consultants.repo.findBySlug(slug));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const consultant = await load((await params).slug);
  return { title: consultant?.name ?? "Mentor" };
}

export default async function ConsultantPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const actor = await requirePortal("USER");
  const [{ slug }, { mode }] = await Promise.all([params, searchParams]);
  const consultant = await load(slug);
  if (!consultant || !consultant.isActive) notFound();

  const [topic] = consultant.expertise;
  const group = topicGroup(topic);
  const workingDays = [...new Set(consultant.availability.map((w) => w.weekday))];

  return (
    <div>
      <Link href="/consultants" className="inline-flex items-center gap-1 text-[13px] text-ink-3 transition-colors hover:text-ink">
        <ChevronLeft className="size-4" /> All mentors
      </Link>

      <div className="mt-6 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <article className="min-w-0">
          <header className="flex items-start gap-5">
            <Avatar name={consultant.name} src={consultant.avatarUrl} size={80} className="ring-4 ring-paper" />
            <div className="min-w-0 pt-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium text-accent-strong">
                {topic ? <CategoryIcon category={topic} className="size-4" /> : null}
                <span>{topic ?? "Mentor"}</span>
                <span className="font-normal text-ink-3">· {GROUP_LABEL[group]}</span>
              </p>
              <h1 className="mt-1 text-[32px] leading-none tracking-[-0.03em]">{consultant.name}</h1>
              <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-ink-2">{consultant.headline}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent-strong">
                <span aria-hidden className="size-1.5 rounded-full bg-accent" /> Accepting sessions
              </p>
            </div>
          </header>

          <dl className="mt-8 grid grid-cols-2 border-y border-line sm:grid-cols-4 [&>div]:border-line max-sm:[&>div:nth-child(-n+2)]:border-b max-sm:[&>div:nth-child(even)]:border-l sm:[&>div+div]:border-l">
            <Fact label="Chat" value={formatMoney(consultant.chatRate)} unit="/min" />
            <Fact label="Call" value={formatMoney(consultant.callRate)} unit="/min" />
            <Fact label="Experience" value={String(consultant.yearsExperience)} unit=" years" />
            <Fact label="Speaks" value={consultant.languages.slice(0, 2).join(", ") || "—"} />
          </dl>

          <section className="mt-10">
            <h2 className="text-[16px] tracking-[-0.01em]">About</h2>
            <div className="mt-3 max-w-prose space-y-4 text-[15px] leading-relaxed text-ink-2">
              {consultant.bio.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-[16px] tracking-[-0.01em]">Helps with</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {consultant.expertise.map((tag) => (
                <li key={tag} className="rounded-[8px] bg-sunken px-2.5 py-1 text-[13px] text-ink-2">
                  {tag}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10">
            <h2 className="text-[16px] tracking-[-0.01em]">Usual hours</h2>
            <p className="mt-1 text-[13px] text-ink-3">{consultant.timezone.replace(/_/g, " ")}</p>
            <ul className="mt-3 max-w-sm text-[14px]">
              {WEEKDAYS.map((day, i) => {
                const windows = consultant.availability.filter((w) => w.weekday === i);
                return (
                  <li key={day} className="flex justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
                    <span className={windows.length ? "shrink-0 text-ink" : "shrink-0 text-ink-3"}>{day}</span>
                    <span className="text-right text-ink-2 tabular">
                      {windows.length
                        ? windows.map((w) => `${formatMinuteOfDay(w.startMinute)} – ${formatMinuteOfDay(w.endMinute)}`).join(", ")
                        : "—"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </article>

        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-[17px] tracking-[-0.01em]">Book a session</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                Our team confirms your time. Chats open in the app; calls get a meeting link.
              </p>
            </div>
            <BookingForm
              consultant={{
                id: consultant.id,
                name: consultant.name,
                timezone: consultant.timezone,
                chatRate: consultant.chatRate,
                callRate: consultant.callRate,
                workingDays,
              }}
              viewerTimeZone={actor.timezone}
              initialMode={mode === "CALL" ? "CALL" : "CHAT"}
              durations={BookingPolicy.durations}
              daysAhead={21}
            />
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Fact({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="min-w-0 px-4 py-4 sm:px-5">
      <dt className="text-[12px] text-ink-3">{label}</dt>
      <dd className="mt-1 truncate font-heading text-[18px] font-semibold tracking-[-0.01em] tabular">
        {value}
        {unit ? <span className="font-sans text-[13px] font-normal text-ink-3">{unit}</span> : null}
      </dd>
    </div>
  );
}
