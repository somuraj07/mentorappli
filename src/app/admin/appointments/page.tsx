import type { Metadata } from "next";
import { AppointmentListView, type ListParams } from "@/components/admin/appointment-list-view";
import { PageHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Appointments" };

export default async function AdminAppointmentsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const actor = await requirePortal("STAFF");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Sessions" description="Every chat and call request across all mentors." />
      <AppointmentListView basePath="/admin/appointments" params={await searchParams} timeZone={actor.timezone} />
    </div>
  );
}
