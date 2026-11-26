import { BriefcaseBusiness, Languages, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import type { Consultant, ConsultantWithSchedule } from "@/modules/consultants/domain/consultant";
import { isWithinHours } from "@/modules/consultants/domain/weekly-schedule";
import { CategoryIcon, GROUP_BANNER, GROUP_LABEL, topicGroup } from "./category-icon";
import { formatMoney, initials } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface CardLinks {
  profile: string;
  chat: string;
  call: string;
}

/** Builds the three links for a card. Signed-out visitors go through sign-up first. */
export function cardLinks(slug: string, signedInAsClient: boolean): CardLinks {
  const profile = `/consultants/${slug}`;
  const wrap = (path: string) => (signedInAsClient ? path : `/register?callbackUrl=${encodeURIComponent(path)}`);
  return { profile: wrap(profile), chat: wrap(`${profile}?mode=CHAT`), call: wrap(`${profile}?mode=CALL`) };
}

/** Experience tier shown as the corner badge. Derived from real years, nothing invented. */
function tier(years: number): string | null {
  if (years >= 15) return "Veteran";
  if (years >= 8) return "Senior";
  return null;
}

/** Rupees without trailing ".00" for whole amounts: ₹33 rather than ₹33.00. */
function rate(paise: number) {
  return formatMoney(paise).replace(/\.00$/, "");
}

/**
 * Mentor card. A banner tinted by the mentor's main topic (icon + topic name) sits
 * on top, the photo overlaps its lower edge, then name, facts, other topics, a
 * verified tag, and the chat price beside a green button.
 */
export function ConsultantCard({
  consultant,
  links,
  className,
}: {
  consultant: Consultant | ConsultantWithSchedule;
  links: CardLinks;
  className?: string;
}) {
  const online = "availability" in consultant && isWithinHours(consultant.availability, consultant.timezone);
  const badge = tier(consultant.yearsExperience);
  const [topic, ...otherTopics] = consultant.expertise;
  const group = topicGroup(topic);

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-pop)]",
        className,
      )}
    >
      {/* Topic banner */}
      <div className={cn("relative h-[104px] overflow-hidden px-4 pt-4 text-white", GROUP_BANNER[group])}>
        {topic ? (
          <CategoryIcon category={topic} className="absolute -right-3 -top-2 size-[112px] text-white/15" />
        ) : null}
        <div className="relative flex items-start justify-between gap-2">
          <span className="inline-flex max-w-[75%] items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-ink shadow-sm">
            {topic ? <CategoryIcon category={topic} className="size-3.5 shrink-0 text-accent" /> : null}
            <span className="truncate">{topic ?? "Mentor"}</span>
          </span>
          {badge ? <span className="rounded-full bg-white/20 px-2.5 py-1 text-[12px] font-medium backdrop-blur-sm">{badge}</span> : null}
        </div>
        <p className="relative mt-2 text-[12px] text-white/85">{GROUP_LABEL[group]}</p>
      </div>

      {/* Photo over the banner edge */}
      <div className="relative -mt-9 px-4">
        <div className="relative size-[72px] overflow-hidden rounded-full bg-accent-soft ring-4 ring-surface">
          {consultant.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote avatars from arbitrary hosts
            <img src={consultant.avatarUrl} alt="" width={72} height={72} loading="lazy" decoding="async" className="size-full object-cover" />
          ) : (
            <span aria-hidden className="grid size-full place-items-center font-heading text-[22px] font-semibold text-accent-strong">
              {initials(consultant.name)}
            </span>
          )}
        </div>
        {online ? (
          <span className="absolute bottom-1 left-[68px] flex items-center gap-1.5 rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-success shadow-sm ring-1 ring-line">
            <span className="size-1.5 rounded-full bg-success" /> In hours now
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        <h3 className="truncate text-[17px] tracking-[-0.01em]">
          <Link href={links.profile} className="after:absolute after:inset-0">
            {consultant.name}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-center gap-3 text-[13px] text-ink-2">
          <span className="flex min-w-0 items-center gap-1">
            <Languages className="size-3.5 shrink-0 text-ink-3" />
            <span className="truncate">{consultant.languages.slice(0, 2).join(", ")}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1">
            <BriefcaseBusiness className="size-3.5 text-ink-3" /> {consultant.yearsExperience} yrs
          </span>
        </p>

        {otherTopics.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {otherTopics.slice(0, 2).map((t) => (
              <li key={t} className="max-w-full truncate rounded-[8px] bg-sunken px-2 py-1 text-[12px] text-ink-2">
                {t}
              </li>
            ))}
            {otherTopics.length > 2 ? <li className="px-1 py-1 text-[12px] text-ink-3">+{otherTopics.length - 2}</li> : null}
          </ul>
        ) : null}

        {/* True by construction: only active profiles are listed. (No verification process exists, so no "verified" claim.) */}
        <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-[8px] bg-accent-soft px-2 py-1 text-[12px] font-medium text-accent-strong">
          <span aria-hidden className="size-1.5 rounded-full bg-accent" /> Accepting sessions
        </p>

        <div aria-hidden className="min-h-4 flex-1" />
        <dl className="grid grid-cols-2 border-t border-line pt-3">
          <div>
            <dt className="text-[12px] text-ink-3">Chat</dt>
            <dd className="mt-0.5 font-heading text-[17px] font-semibold tabular">
              {rate(consultant.chatRate)}
              <span className="font-sans text-[12px] font-normal text-ink-3">/min</span>
            </dd>
          </div>
          <div className="border-l border-line pl-3">
            <dt className="text-[12px] text-ink-3">Call</dt>
            <dd className="mt-0.5 font-heading text-[17px] font-semibold tabular">
              {rate(consultant.callRate)}
              <span className="font-sans text-[12px] font-normal text-ink-3">/min</span>
            </dd>
          </div>
        </dl>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link
            href={links.chat}
            className="relative z-10 inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-primary text-[14px] font-medium text-on-primary transition-colors hover:bg-accent-deep"
          >
            <MessageSquare className="size-4" /> Chat
          </Link>
          <Link
            href={links.call}
            className="relative z-10 inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] border border-accent/50 bg-surface text-[14px] font-medium text-accent-strong transition-colors hover:bg-accent-soft"
          >
            <Phone className="size-4" /> Call
          </Link>
        </div>
      </div>
    </article>
  );
}
