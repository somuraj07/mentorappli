import { AppHeader } from "@/components/layout/app-header";
import { MessagesSquare, RotateCcw } from "lucide-react";
import { HeroCarousel, type HeroSlide } from "@/components/home/hero-carousel";
import { ClosingCta, Faq, HowItWorks, TrustSection } from "@/components/home/landing-sections";
import { ReminderStrip } from "@/components/home/sections";
import { topicCardItems } from "@/components/home/topic-card-items";
import { TopicExplorer } from "@/components/home/topic-explorer";
import { Brand } from "@/components/layout/brand";
import { SiteFooter } from "@/components/layout/site-footer";
import { ButtonLink } from "@/components/ui/button";
import { MarketingTabBar } from "@/components/layout/marketing-nav";
import { formatMoney } from "@/lib/format";
import { TOPIC_CARDS } from "@/modules/consultants/domain/consultant";
import { HOME_BY_ROLE } from "@/modules/identity/presentation/routing-policy";
import { currentActor } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const dynamic = "force-dynamic";

const FAQ = [
  {
    q: "How does pricing work?",
    a: "Chat and call each have a per-minute rate, shown before you book. Your session price is the rate times the length you choose. No subscriptions.",
  },
  {
    q: "What if my mentor can't take my request?",
    a: "Your mentor checks availability and confirms the time. If your request isn't accepted, you get a full refund.",
  },
  {
    q: "How do I pay?",
    a: "By UPI, when you request your slot.",
  },
  {
    q: "Where do chats and calls happen?",
    a: "Chats happen right here, in a private room that opens before your session. For calls, we send you a Google Meet or Zoom link.",
  },
  {
    q: "Is it really private?",
    a: "Yes. Every session is one-to-one between you and your mentor.",
  },
];

export default async function LandingPage() {
  const [actor, practice] = await Promise.all([currentActor(), container().practice.repo.get()]);
  const home = actor ? HOME_BY_ROLE[actor.role] : null;
  const asClient = actor?.role === "USER";
  const isAdmin = actor?.role === "ADMIN";
  const pathFor = (path: string) => (asClient ? path : isAdmin ? "/admin/settings" : `/register?callbackUrl=${encodeURIComponent(path)}`);
  const browse = pathFor("/book");
  const callHref = pathFor("/book?mode=CALL");
  // Header button: visitors sign in first and land on booking; signed-in people go straight to their place.
  const talkHref = !actor ? `/login?callbackUrl=${encodeURIComponent("/book")}` : asClient ? "/book" : (home ?? "/");
  const lowest = Math.min(practice.chatRate, practice.callRate);
  const from = lowest > 0 ? formatMoney(lowest).replace(/\.00$/, "") : null;

  const slides: HeroSlide[] = [
    {
      eyebrow: "Private, one-to-one mentoring",
      title: "Someone experienced",
      accent: "in your corner",
      body: from ? `Private mentoring by chat or call, from ${from}/min.` : "Private mentoring by chat or call.",
      cta: { href: browse, label: "Let's talk" },
      secondary: { href: "#how", label: "How it works" },
    },
    {
      eyebrow: "Work & office",
      title: "Office politics",
      accent: "wearing you down?",
      body: "Plan your next move with someone who has been there.",
      cta: { href: callHref, label: "Book a call" },
    },
    {
      eyebrow: "Family & personal",
      title: "Trouble at home,",
      accent: "or a heavy week?",
      body: "Talk privately, one-to-one, whenever suits you.",
      cta: { href: pathFor(`/book?topic=${encodeURIComponent("Emotional support")}`), label: "Start a chat" },
    },
  ];

  return (
    <div className="min-h-dvh">
      <AppHeader
        width="max-w-6xl"
        navFrom="md"
        brand={<Brand />}
        actions={
          <ButtonLink href={talkHref} size="sm" className="h-9 rounded-full px-4">
            <MessagesSquare /> Let&apos;s talk
          </ButtonLink>
        }
      />

      <main id="main" className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-5 sm:gap-20 sm:px-6 sm:py-8">
        {/* Hero, categories and topics */}
        <section id="top" className="scroll-mt-24">
          <div id="topics" className="scroll-mt-24">
            <TopicExplorer
              items={topicCardItems(TOPIC_CARDS, pathFor)}
              offer={{ chatRate: practice.chatRate, callRate: practice.callRate, isActive: practice.isActive }}
              hero={<HeroCarousel slides={slides} />}
              reminder={
                <ReminderStrip
                  icon={RotateCcw}
                  title="Full refund if not accepted"
                  text="Pay by UPI · your mentor confirms the time"
                  action={{ href: "#how", label: "How it works" }}
                />
              }
              title="What we can help with"
              seeAllHref={browse}
              otherHref={pathFor(`/book?topic=${encodeURIComponent("Something else")}`)}
            />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-24">
          <HowItWorks rate={from} />
        </section>

        <section aria-label="Why Shaakyia">
          <TrustSection ctaHref={browse} />
        </section>

        <section aria-label="Frequently asked questions">
          <Faq items={FAQ} />
        </section>

        <ClosingCta
          primary={home ? { href: browse, label: "Book a session" } : { href: "/register", label: "Create free account" }}
          secondary={home ? undefined : { href: "/login", label: "Sign in" }}
        />
      </main>

      <SiteFooter className="pb-28 md:pb-0" />
      <MarketingTabBar talkHref={browse} />
    </div>
  );
}
