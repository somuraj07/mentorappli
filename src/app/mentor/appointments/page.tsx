import type { Metadata } from "next";
import { AppointmentListView, type ListParams } from "@/components/admin/appointment-list-view";
import { PageHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Sessions" };

export default async function MentorAppointmentsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const actor = await requirePortal("MENTOR");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Sessions" description="Every request and session booked with you." />
      <AppointmentListView
        basePath="/mentor/appointments"
        portal="/mentor"
        consultantId={actor.consultantId!}
        params={await searchParams}
        timeZone={actor.timezone}
      />
    </div>
  );
}
