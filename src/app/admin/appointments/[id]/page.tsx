import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppointmentManageView } from "@/components/admin/appointment-manage-view";
import { isSuperAdmin } from "@/modules/identity/domain/role";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Review appointment" };

export default async function AdminAppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePortal("STAFF");
  const { id } = await params;
  const { queries } = container().appointments;

  const [a, timeline] = await Promise.all([queries.getForAdmin(id), queries.timeline(id)]);
  if (!a) notFound();

  return (
    <AppointmentManageView
      a={a}
      timeline={timeline}
      timeZone={actor.timezone}
      basePath="/admin"
      back={a.status === "PENDING" ? { href: "/admin/requests", label: "Requests" } : { href: "/admin/appointments", label: "Appointments" }}
      consultantHref={isSuperAdmin(actor.role) ? `/admin/consultants/${a.consultant.id}` : undefined}
    />
  );
}
