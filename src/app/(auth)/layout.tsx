import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { formatMoney } from "@/lib/format";
import { logger } from "@/core/logger";
import { MENTORSHIP_CATEGORIES } from "@/modules/consultants/domain/consultant";
import { container } from "@/server/container";

export const dynamic = "force-dynamic";

/** Live prices for the panel. Falls back to "how it works" when bookings are closed. */
async function listing() {
  try {
    const practice = await container().practice.repo.get();
    if (!practice.isActive) return null;
    return {
      chatRate: practice.chatRate,
      callRate: practice.callRate,
      topics: MENTORSHIP_CATEGORIES.slice(0, 4),
    };
  } catch (error) {
    // The sign-in form must render even if this decorative query fails.
    logger.error("auth panel listing failed", { error });
    return null;
  }
}

const STEPS = ["Pick what's on your mind", "Request a chat or call at a time that suits you", "We confirm it and send the link"];

function MentorLine({ data, className }: { data: NonNullable<Awaited<ReturnType<typeof listing>>>; className?: string }) {
  return (
    <p className={`text-[13px] leading-5 text-white/85 ${className ?? ""}`}>
      <span className="font-semibold text-white">Taking sessions now</span>
      <br />
      Chat <span className="font-semibold text-white tabular">{formatMoney(data.chatRate)}/min</span> · Call{" "}
      <span className="font-semibold text-white tabular">{formatMoney(data.callRate)}/min</span>
    </p>
  );
}

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const data = await listing();

  return (
    <div className="min-h-dvh bg-paper-warm text-ink lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Phones and tablets: green banner on top */}
      <header className="bg-banner px-5 pb-14 pt-[max(24px,env(safe-area-inset-top))] text-white sm:px-8 lg:hidden">
        <Brand className="text-white" />
        <p className="mt-8 max-w-[420px] font-heading text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[32px]">
          Talk it through with someone who has been there
        </p>
        {data ? <MentorLine data={data} className="mt-5" /> : <p className="mt-3 text-[14px] text-white/85">Private chats and calls, confirmed by a person</p>}
      </header>

      {/* Desktop: green panel on the left */}
      <aside className="bg-banner sticky top-0 hidden h-dvh flex-col justify-between p-12 text-white lg:flex">
        <Brand className="text-white" />

        <div className="max-w-[440px]">
          <p className="font-heading text-[44px] font-semibold leading-[1.1] tracking-[-0.025em]">
            Talk it through with someone who has been there
          </p>

          {data ? (
            <>
              <MentorLine data={data} className="mt-10" />
              {data.topics.length ? (
                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Popular topics">
                  {data.topics.map((t) => (
                    <li key={t} className="rounded-full bg-white/12 px-3 py-1.5 text-[13px] text-white">
                      {t}
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : (
            <ol className="mt-10 flex flex-col gap-4">
              {STEPS.map((step, i) => (
                <li key={step} className="flex items-center gap-4 text-[15px] text-white/90">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15 font-heading text-[14px] font-semibold">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          )}
        </div>

        <p className="text-[13px] text-white/75">A person checks every request and confirms your session</p>
      </aside>

      {/* Form: a white sheet over the banner on phones, plain column on desktop */}
      <main id="main" className="relative -mt-8 flex min-h-[calc(100dvh-220px)] flex-col rounded-t-[28px] bg-surface px-5 pb-[max(32px,env(safe-area-inset-bottom))] pt-8 shadow-[0_-12px_32px_-20px_rgb(23_33_27/0.35)] sm:px-8 lg:mt-0 lg:min-h-dvh lg:rounded-none lg:bg-paper-warm lg:px-16 lg:shadow-none">
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col lg:justify-center lg:py-10">{children}</div>
        <nav aria-label="Legal" className="mx-auto mt-8 flex w-full max-w-[420px] flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-muted">
          <Link href="/legal/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/legal/terms" className="hover:text-ink">Terms</Link>
          <Link href="/legal/refunds" className="hover:text-ink">Refunds</Link>
          <Link href="/legal/cookies" className="hover:text-ink">Cookies</Link>
        </nav>
      </main>
    </div>
  );
}
