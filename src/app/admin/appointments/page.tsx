import type { Metadata } from "next";
import { AppointmentListView, type ListParams } from "@/components/admin/appointment-list-view";
import { CalendarCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Appointments" };

export default async function AdminAppointmentsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const actor = await requirePortal("ADMIN");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader icon={CalendarCheck} title="Sessions" />
      <AppointmentListView basePath="/admin/appointments" params={await searchParams} timeZone={actor.timezone} />
    </div>
  );
}
