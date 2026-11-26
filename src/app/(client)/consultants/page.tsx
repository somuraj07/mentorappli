import type { Metadata } from "next";
import { cardLinks, ConsultantCard } from "@/components/consultants/consultant-card";
import { MENTORSHIP_CATEGORIES } from "@/modules/consultants/domain/consultant";
import { Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { MentorSearch } from "@/components/home/sections";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Mentors" };

export default async function ConsultantsPage({ searchParams }: { searchParams: Promise<{ topic?: string; q?: string }> }) {
  await requirePortal("USER");
  const { topic, q } = await searchParams;
  const query = q?.trim().toLowerCase() ?? "";
  const all = await container().consultants.queries.listActive();

  // Standard categories first (in their fixed order), then any extra tags mentors use.
  const used = new Set(all.flatMap((c) => c.expertise));
  const topics = [
    ...MENTORSHIP_CATEGORIES.filter((c) => used.has(c)),
    ...[...used].filter((t) => !(MENTORSHIP_CATEGORIES as readonly string[]).includes(t)).sort(),
  ];
  const matches = (c: (typeof all)[number]) =>
    !query || [c.name, c.headline, ...c.expertise, ...c.languages].some((field) => field.toLowerCase().includes(query));
  const list = all.filter((c) => (!topic || c.expertise.includes(topic)) && matches(c));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <PageHeader
          serif
          title={topic ?? (query ? `Results for “${q!.trim()}”` : "Mentors")}
          description="Pick a mentor, then chat in the app or book a call. You'll choose a time on the next screen."
        />
        <MentorSearch defaultValue={q} className="max-w-xl" />
      </div>

      {topics.length > 1 ? (
        <nav aria-label="Filter by topic" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-1 sm:px-1">
          <TopicChip label="All" href="/consultants" active={!topic} />
          {topics.map((t) => (
            <TopicChip key={t} label={t} href={`/consultants?topic=${encodeURIComponent(t)}`} active={t === topic} />
          ))}
        </nav>
      ) : null}

      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((c) => (
            <ConsultantCard key={c.id} consultant={c} links={cardLinks(c.slug, true)} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState title="No one matches that" description="Try another topic or search term, or view everyone." />
        </Card>
      )}
    </div>
  );
}

function TopicChip({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <a
      href={href}
      aria-current={active ? "true" : undefined}
      className={
        active
          ? "flex h-10 shrink-0 items-center rounded-full bg-primary px-4 text-[14px] font-medium text-on-primary"
          : "flex h-10 shrink-0 items-center rounded-full border border-line bg-surface px-4 text-[14px] text-ink-2 transition-colors hover:border-accent/40 hover:text-accent-strong"
      }
    >
      {label}
    </a>
  );
}
