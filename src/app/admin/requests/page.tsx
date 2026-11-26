import type { Metadata } from "next";
import { AppointmentListView, type ListParams } from "@/components/admin/appointment-list-view";
import { PageHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Requests" };

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const actor = await requirePortal("STAFF");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Requests"
        description="Clients waiting for a reply, oldest first. Open one to check availability and send a link."
      />
      <AppointmentListView
        basePath="/admin/requests"
        params={await searchParams}
        timeZone={actor.timezone}
        lockedStatus="PENDING"
      />
    </div>
  );
}
