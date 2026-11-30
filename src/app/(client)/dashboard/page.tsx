import type { Metadata } from "next";
import { CalendarClock, Hourglass, MessageSquare, Sprout } from "lucide-react";
import Link from "next/link";
import { AppointmentRow } from "@/components/appointments/appointment-row";
import { HeroCarousel, type HeroSlide } from "@/components/home/hero-carousel";
import { ReminderStrip, TrustStrip } from "@/components/home/sections";
import { topicCardItems } from "@/components/home/topic-card-items";
import { TopicExplorer } from "@/components/home/topic-explorer";
import { Alert, Card, CardHeader, EmptyState } from "@/components/ui/primitives";
import { formatDate, formatMoney, formatRelative, formatTimeRange } from "@/lib/format";
import { TOPIC_CARDS } from "@/modules/consultants/domain/consultant";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Home" };

export default async function DashboardPage() {
  const actor = await requirePortal("USER");
  const { appointments, practice } = container();

  const [upcoming, pending, counts, offer] = await Promise.all([
    appointments.queries.listForClient(actor.id, "upcoming"),
    appointments.queries.listForClient(actor.id, "pending"),
    appointments.queries.countsForClient(actor.id),
    practice.repo.get(),
  ]);

  const [next, ...later] = upcoming;
  const lowest = Math.min(offer.chatRate, offer.callRate);

  const slides: HeroSlide[] = [
    {
      eyebrow: "Private, one-to-one",
      title: "Talk it through",
      accent: "today",
      body: "Private, one-to-one mentoring by chat or call.",
      cta: { href: "/book?mode=CHAT", label: "Start a chat" },
      secondary: { href: "/book?kind=EMERGENCY", label: "Emergency? Talk now" },
    },
    {
      eyebrow: "Work & office",
      title: "Office politics",
      accent: "wearing you down?",
      body: "Plan your next move with someone who has been there.",
      cta: { href: `/book?topic=${encodeURIComponent("Office politics")}&mode=CALL`, label: "Book a call" },
    },
    {
      eyebrow: "Business strategy",
      title: "A business at",
      accent: "a crossroads?",
      body: lowest > 0 ? `Talk strategy with an experienced mentor, from ${formatMoney(lowest).replace(/\.00$/, "")}/min.` : "Talk strategy with an experienced mentor.",
      cta: { href: `/book?topic=${encodeURIComponent("Business strategies")}`, label: "Let's talk" },
    },
  ];

  const reminder = next ? (
    <ReminderStrip
      icon={next.mode === "CHAT" ? MessageSquare : CalendarClock}
      title={`Next ${next.mode === "CHAT" ? "chat" : "call"} ${formatRelative(next.scheduledStart!)}`}
      text={`${formatTimeRange(next.scheduledStart!, next.scheduledEnd!, actor.timezone)} · ${next.topic}`}
      action={
        next.mode === "CHAT"
          ? { href: `/appointments/${next.id}/chat`, label: "Open chat" }
          : next.meetingUrl
            ? { href: next.meetingUrl, label: "Join", external: true }
            : { href: `/appointments/${next.id}`, label: "Details" }
      }
    />
  ) : counts.pending ? (
    <ReminderStrip
      icon={Hourglass}
      title="Request sent"
      text={`We're confirming ${counts.pending === 1 ? "your time" : `${counts.pending} requests`}`}
      action={{ href: "/appointments?tab=pending", label: "View" }}
    />
  ) : (
    <ReminderStrip icon={Sprout} title="Nothing booked yet" text="Your first chat can start today" action={{ href: "/book", label: "Book" }} />
  );

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <div>
        <header className="mb-4 sm:mb-6">
          <p className="text-[13px] text-ink-3">{formatDate(new Date(), actor.timezone)}</p>
          <h1 className="mt-0.5 font-display text-[28px] font-medium sm:text-[38px]">
            Hello, <em className="italic text-gold-ink">{actor.name?.split(" ")[0] ?? "there"}</em>
          </h1>
        </header>

        {!offer.isActive ? (
          <Alert tone="info" className="mb-4">New bookings are paused right now. Your existing sessions aren&apos;t affected.</Alert>
        ) : null}

        <TopicExplorer
          items={topicCardItems(TOPIC_CARDS, (path) => path)}
          offer={{ chatRate: offer.chatRate, callRate: offer.callRate, isActive: offer.isActive }}
          hero={<HeroCarousel slides={slides} />}
          reminder={reminder}
          seeAllHref="/book"
          otherHref={`/book?topic=${encodeURIComponent("Something else")}`}
        />
      </div>

      {(later.length > 0 || pending.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <Card className="overflow-hidden">
            <CardHeader
              title="Awaiting confirmation"
              description="Your mentor checks availability and confirms"
              action={<Link href="/appointments?tab=pending" className="text-[13px] font-medium text-accent-strong">See all</Link>}
            />
            {pending.length ? (
              <div className="divide-y divide-line">
                {pending.slice(0, 4).map((a) => (
                  <AppointmentRow key={a.id} appointment={a} timeZone={actor.timezone} />
                ))}
              </div>
            ) : (
              <EmptyState title="Nothing pending" description="New requests show up here until they're confirmed." />
            )}
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Coming up"
              action={<Link href="/appointments" className="text-[13px] font-medium text-accent-strong">See all</Link>}
            />
            {later.length ? (
              <div className="divide-y divide-line">
                {later.slice(0, 4).map((a) => (
                  <AppointmentRow key={a.id} appointment={a} timeZone={actor.timezone} />
                ))}
              </div>
            ) : (
              <EmptyState title="No other sessions booked" />
            )}
          </Card>
        </div>
      )}

      <TrustStrip />
    </div>
  );
}
