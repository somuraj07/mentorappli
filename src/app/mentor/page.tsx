import type { Metadata } from "next";
import Link from "next/link";
import { AppointmentsTable } from "@/components/admin/appointments-table";
import { Stat } from "@/components/admin/stat";
import { ListingToggle } from "@/components/mentor/listing-toggle";
import { ButtonLink } from "@/components/ui/button";
import { Alert, Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatDate } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function MentorHomePage() {
  const actor = await requirePortal("MENTOR");
  const consultantId = actor.consultantId!;
  const { appointments, consultants } = container();

  const [profile, counts, pending, confirmed] = await Promise.all([
    consultants.repo.findById(consultantId),
    appointments.queries.countByStatus(consultantId),
    appointments.queries.listForAdmin({ status: "PENDING", consultantId, page: 1, pageSize: 10 }),
    appointments.queries.listForAdmin({ status: "CONFIRMED", consultantId, page: 1, pageSize: 10 }),
  ]);
  if (!profile) return null;
  const noHours = profile.availability.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Overview" description={formatDate(new Date(), actor.timezone)} />

      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[16px] font-medium">
            Your profile {profile.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="warning">Not active</Badge>}
          </p>
          <p className="mt-1 text-sm text-ink-2">
            {profile.isActive
              ? "Clients can see you and book sessions. New paid requests land here."
              : noHours
                ? "Set your working hours, then activate your profile so clients can book you."
                : "Clients can't see you yet. Activate your profile when you're ready to take sessions."}
          </p>
        </div>
        {noHours && !profile.isActive ? (
          <ButtonLink href="/mentor/profile">Set working hours</ButtonLink>
        ) : (
          <ListingToggle listed={profile.isActive} size="lg" />
        )}
      </Card>

      {!profile.isActive && counts.PENDING + counts.CONFIRMED > 0 ? (
        <Alert tone="info" title="You still have open sessions">
          Pausing only stops new bookings. Answer and run the sessions below as usual.
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Waiting for you" value={counts.PENDING} emphasis={counts.PENDING > 0} />
        <Stat label="Confirmed" value={counts.CONFIRMED} />
        <Stat label="Completed" value={counts.COMPLETED} />
      </div>

      <Card className="overflow-hidden">
        <CardHeader
          title="New requests"
          description="Paid and waiting. Confirm a time (and a meeting link for calls) or decline — a decline flags a refund."
          action={counts.PENDING > 10 ? <Link href="/mentor/appointments?status=PENDING" className="text-[13px] text-accent-strong">All {counts.PENDING} →</Link> : null}
        />
        {pending.items.length ? (
          <AppointmentsTable items={pending.items} timeZone={actor.timezone} showRequestedAge basePath="/mentor" />
        ) : (
          <EmptyState title="No new requests" description={profile.isActive ? "You'll be notified the moment a client books." : "Activate your profile to start receiving requests."} />
        )}
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="Upcoming sessions" />
        {confirmed.items.length ? (
          <AppointmentsTable items={confirmed.items} timeZone={actor.timezone} basePath="/mentor" />
        ) : (
          <EmptyState title="Nothing scheduled" description="Confirmed sessions show up here." />
        )}
      </Card>
    </div>
  );
}
