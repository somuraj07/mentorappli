import type { Metadata } from "next";
import { AppointmentListView, type ListParams } from "@/components/admin/appointment-list-view";
import { Inbox } from "lucide-react";
import { PageHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Requests" };

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const actor = await requirePortal("ADMIN");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={Inbox}
        title="Requests"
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
