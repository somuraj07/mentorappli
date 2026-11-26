import type { Metadata } from "next";
import { Clock, LockKeyhole, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import { AppointmentRow } from "@/components/appointments/appointment-row";
import { NextSessionCard } from "@/components/appointments/session-card";
import { cardLinks, ConsultantCard } from "@/components/consultants/consultant-card";
import {
  bannerPrimary,
  bannerSecondary,
  CardRow,
  GreenBanner,
  MentorSearch,
  SectionHeading,
  TopicGrid,
  TrustStrip,
} from "@/components/home/sections";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/format";
import { MENTORSHIP_CATEGORIES } from "@/modules/consultants/domain/consultant";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Home" };

export default async function DashboardPage() {
  const actor = await requirePortal("USER");
  const { appointments, consultants } = container();

  const [upcoming, pending, counts, featured] = await Promise.all([
    appointments.queries.listForClient(actor.id, "upcoming"),
    appointments.queries.listForClient(actor.id, "pending"),
    appointments.queries.countsForClient(actor.id),
    consultants.queries.listActive(),
  ]);

  const [next, ...later] = upcoming;
  const isNew = counts.upcoming + counts.pending + counts.past === 0;
  const topicHref = (t: string) => `/consultants?topic=${encodeURIComponent(t)}`;

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <header className="flex flex-col gap-4">
        <div>
          <p className="text-[13px] text-ink-3">{formatDate(new Date(), actor.timezone)}</p>
          <h1 className="mt-1 text-[24px] tracking-[-0.02em] sm:text-[28px]">Your sessions</h1>
        </div>
        <MentorSearch />
      </header>

      {next ? (
        <NextSessionCard appointment={next} timeZone={actor.timezone} />
      ) : (
        <GreenBanner
          eyebrow={counts.pending ? "Request sent" : "Something on your mind?"}
          title={counts.pending ? "We're confirming your time" : "Talk it through today"}
          facts={[
            { icon: Clock, text: "Full refund if your request isn't accepted" },
            { icon: LockKeyhole, text: "Private, one-to-one · chat or call" },
          ]}
          image={featured[0]?.avatarUrl}
          actions={
            <>
              <Link href="/consultants" className={bannerPrimary}>
                <MessageSquare /> Start a chat
              </Link>
              <Link href="/consultants" className={bannerSecondary}>
                <Phone /> Book a call
              </Link>
            </>
          }
        />
      )}

      <section>
        <SectionHeading title="Popular topics" href="/consultants" />
        <TopicGrid topics={MENTORSHIP_CATEGORIES.slice(0, 7)} hrefFor={topicHref} moreHref="/consultants" />
      </section>

      <section>
        <SectionHeading title={isNew ? "Recommended for you" : "Book again"} href="/consultants" linkLabel="View all" />
        {featured.length ? (
          <CardRow>
            {featured.slice(0, 4).map((c) => (
              <ConsultantCard key={c.id} consultant={c} links={cardLinks(c.slug, true)} />
            ))}
          </CardRow>
        ) : (
          <Card>
            <EmptyState
              title="No mentors yet"
              description="Our team is onboarding mentors. Check back soon."
              action={<ButtonLink href="/notifications" variant="secondary" size="sm">Notifications</ButtonLink>}
            />
          </Card>
        )}
      </section>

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
