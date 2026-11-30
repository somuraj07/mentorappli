import type { Metadata } from "next";
import { AvailabilityEditor } from "@/components/admin/availability-editor";
import { PracticeForm } from "@/components/admin/practice-form";
import { Alert, Badge, Card, CardHeader, PageHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Prices & hours" };

export default async function PracticeSettingsPage() {
  await requirePortal("ADMIN");
  const { availability, ...practice } = await container().practice.repo.get();

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Prices & hours"
        description="What clients see when they book. You are the only mentor; every request comes to you."
        actions={<Badge tone={practice.isActive ? "success" : "neutral"}>{practice.isActive ? "Accepting bookings" : "Bookings closed"}</Badge>}
      />

      {availability.length === 0 ? (
        <Alert tone="warning" title="No working hours yet">
          Clients can&apos;t book until at least one day has hours. Add them, then switch on bookings.
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <Card className="lg:self-start">
          <CardHeader title="Prices & bookings" />
          <div className="p-5">
            <PracticeForm practice={practice} hasHours={availability.length > 0} />
          </div>
        </Card>

        <Card className="lg:self-start">
          <CardHeader title="Working hours" description="Used to offer slots and to check availability when you confirm." />
          <AvailabilityEditor timeZone={practice.timezone} initial={availability} />
        </Card>
      </div>
    </div>
  );
}
