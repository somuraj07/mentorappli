import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppointmentManageView } from "@/components/admin/appointment-manage-view";
import { canOperateConsultant } from "@/modules/identity/domain/scope";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Session" };

export default async function MentorAppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePortal("MENTOR");
  const { id } = await params;
  const { queries } = container().appointments;

  const a = await queries.getForAdmin(id);
  // Another mentor's appointment looks exactly like a missing one.
  if (!a || !canOperateConsultant(actor, a.consultant.id)) notFound();
  const timeline = await queries.timeline(id);

  return (
    <AppointmentManageView
      a={a}
      timeline={timeline}
      timeZone={actor.timezone}
      basePath="/mentor"
      back={{ href: a.status === "PENDING" ? "/mentor" : "/mentor/appointments", label: a.status === "PENDING" ? "Overview" : "Sessions" }}
    />
  );
}
