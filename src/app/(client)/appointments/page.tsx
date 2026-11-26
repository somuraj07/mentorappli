import type { Metadata } from "next";
import { AppointmentRow } from "@/components/appointments/appointment-row";
import { ButtonLink } from "@/components/ui/button";
import { Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import type { ClientScope } from "@/modules/appointments/application/ports";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "My sessions" };

const TABS: { scope: ClientScope; label: string; empty: string }[] = [
  { scope: "upcoming", label: "Upcoming", empty: "Confirmed sessions will appear here with their meeting link." },
  { scope: "pending", label: "Awaiting confirmation", empty: "You have no open requests." },
  { scope: "past", label: "Past", empty: "Completed, declined and cancelled sessions end up here." },
];

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const actor = await requirePortal("USER");
  const { tab } = await searchParams;
  const scope: ClientScope = TABS.some((t) => t.scope === tab) ? (tab as ClientScope) : "upcoming";

  const { queries } = container().appointments;
  const [items, counts] = await Promise.all([queries.listForClient(actor.id, scope), queries.countsForClient(actor.id)]);
  const current = TABS.find((t) => t.scope === scope)!;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader serif title="My sessions" actions={<ButtonLink href="/consultants">Find a mentor</ButtonLink>} />

      <div>
        <SegmentedNav
          items={TABS.map((t) => ({
            href: `/appointments?tab=${t.scope}`,
            label: t.label,
            count: counts[t.scope],
            active: t.scope === scope,
          }))}
        />
        <Card className="mt-6 overflow-hidden">
          {items.length ? (
            <div className="divide-y divide-line">
              {items.map((a) => (
                <AppointmentRow key={a.id} appointment={a} timeZone={actor.timezone} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={`No ${current.label.toLowerCase()} sessions`}
              description={current.empty}
              action={scope !== "past" ? <ButtonLink href="/consultants" variant="secondary" size="sm">Find a mentor</ButtonLink> : undefined}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
