import { AppHeader } from "@/components/layout/app-header";
import { Clock, MessageSquare, MessagesSquare, Phone } from "lucide-react";
import Link from "next/link";
import {
  bannerPrimary,
  bannerSecondary,
  CardRow,
  GreenBanner,
  SectionHeading,
  TopicGrid,
  TrustStrip,
} from "@/components/home/sections";
import { cardLinks, ConsultantCard } from "@/components/consultants/consultant-card";
import { Brand } from "@/components/layout/brand";
import { SiteFooter } from "@/components/layout/site-footer";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { MarketingTabBar } from "@/components/layout/marketing-nav";
import { formatMoney } from "@/lib/format";
import { MENTORSHIP_CATEGORIES } from "@/modules/consultants/domain/consultant";
import { isStaff } from "@/modules/identity/domain/role";
import { HOME_BY_ROLE } from "@/modules/identity/presentation/routing-policy";
import { currentActor } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    title: "Choose a mentor",
    body: "Filter by what you're facing: a startup decision, a hostile boss, a family rift. See each mentor's chat and call price per minute up front.",
  },
  {
    title: "Pick chat or call, and a time",
    body: "Request the slot that suits you and pay by UPI. Your mentor confirms the time, or you get a full refund.",
  },
  {
    title: "Talk privately",
    body: "Chats happen right here in a private room that opens before your session. For calls, we send a Google Meet or Zoom link.",
  },
];

export default async function LandingPage() {
  const [actor, consultants] = await Promise.all([currentActor(), container().consultants.queries.listActive()]);
  const home = actor ? HOME_BY_ROLE[actor.role] : null;
  const asClient = actor?.role === "USER";
  const staffBrowse = actor?.role === "MENTOR" ? "/mentor/profile" : "/admin/consultants";
  const topicHref = (topic: string) => {
    const path = `/consultants?topic=${encodeURIComponent(topic)}`;
    return asClient ? path : actor ? staffBrowse : `/register?callbackUrl=${encodeURIComponent(path)}`;
  };
  const lowestChat = consultants.length ? Math.min(...consultants.map((c) => c.chatRate)) : null;
  const browse = asClient ? "/consultants" : actor ? staffBrowse : "/register?callbackUrl=%2Fconsultants";

  return (
    <div className="min-h-dvh">
      <AppHeader
        width="max-w-6xl"
        navFrom="md"
        brand={<Brand />}
        actions={
          home ? (
            <ButtonLink href={home} size="sm" className="h-9 px-3.5">
              {actor && isStaff(actor.role) ? "Admin" : actor?.role === "MENTOR" ? "Mentor portal" : "My sessions"}
            </ButtonLink>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm" className="h-9 px-3.5">
                Sign in
              </ButtonLink>
              <ButtonLink href={browse} size="sm" className="h-9 px-3.5">
                <MessagesSquare /> Let&apos;s talk
              </ButtonLink>
            </>
          )
        }
      />

      <main id="main" className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-6 sm:gap-20 sm:px-6 sm:py-10">
        {/* Hero */}
        <section id="top" className="scroll-mt-24">
          <GreenBanner
            className="min-h-[340px] sm:min-h-[420px] [&>div:last-child]:sm:p-12"
            eyebrow="Private, one-to-one mentoring"
            title={
              <>
                Someone experienced
                <br className="hidden sm:block" /> in your corner
              </>
            }
            facts={[
              { icon: MessagesSquare, text: "Chat in the app or talk on a call" },
              { icon: Clock, text: lowestChat !== null ? `From ${formatMoney(lowestChat)}/min · full refund if not accepted` : "Full refund if not accepted" },
            ]}
            image={consultants[0]?.avatarUrl}
            actions={
              <>
                <Link href={browse} className={bannerPrimary}>
                  <MessageSquare /> Let&apos;s talk
                </Link>
                <Link href={browse} className={bannerSecondary}>
                  <Phone /> Book a call
                </Link>
              </>
            }
          />
          <p className="mx-auto mt-6 max-w-2xl text-center text-[15px] leading-relaxed text-ink-2">
            Office and political games, a business at a crossroads, trouble at home, or just getting through a heavy week.
            Talk to someone who has been there.
          </p>
        </section>

        {/* Topics */}
        <section id="topics" className="scroll-mt-24">
          <SectionHeading title="Popular topics" href={browse} />
          <TopicGrid topics={MENTORSHIP_CATEGORIES.slice(0, 7)} hrefFor={topicHref} moreHref={browse} />
        </section>

        {/* Mentors */}
        <section id="mentors" className="scroll-mt-24">
          <SectionHeading
            title={`Our mentors${consultants.length ? ` · ${consultants.length}` : ""}`}
            href={browse}
            linkLabel="View all"
          />
          {consultants.length ? (
            <CardRow>
              {consultants.slice(0, 8).map((c) => (
                <ConsultantCard key={c.id} consultant={c} links={cardLinks(c.slug, asClient)} />
              ))}
            </CardRow>
          ) : (
            <div className="rounded-[var(--radius-lg)] border border-line bg-surface">
              <EmptyState title="No mentors listed yet" description="When someone is available, their photo, prices and hours show up here." />
            </div>
          )}
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-24">
          <SectionHeading title="How it works" />
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-[var(--radius-lg)] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
                <span className="grid size-10 place-items-center rounded-full bg-accent-soft font-heading text-[15px] font-semibold text-accent-strong">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-[17px] tracking-[-0.01em]">{step.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <TrustStrip />

        {!home ? (
          <GreenBanner
            eyebrow="Free to join"
            title="Ready when you are"
            facts={[{ icon: Clock, text: "A free account takes under a minute" }]}
            actions={
              <Link href="/register" className={bannerPrimary}>
                Get started
              </Link>
            }
          />
        ) : null}
      </main>

      <SiteFooter className="pb-28 md:pb-0" />
      <MarketingTabBar talkHref={browse} />
    </div>
  );
}
