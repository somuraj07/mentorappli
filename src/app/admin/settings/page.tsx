import type { Metadata } from "next";
import { Clock, SlidersHorizontal, Tag } from "lucide-react";
import { AvailabilityEditor } from "@/components/admin/availability-editor";
import { PracticeForm } from "@/components/admin/practice-form";
import { Alert, Badge, Card, CardHeader, IconTitle, PageHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Prices & hours" };

export default async function PracticeSettingsPage() {
  await requirePortal("ADMIN");
  const { availability, ...practice } = await container().practice.repo.get();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        icon={SlidersHorizontal}
        title="Prices & hours"
        actions={
          <Badge tone={practice.isActive ? "success" : "neutral"} className="h-8 rounded-full px-3">
            <span className={`size-1.5 rounded-full ${practice.isActive ? "animate-breathe bg-success" : "bg-ink-3"}`} />
            {practice.isActive ? "Accepting bookings" : "Bookings closed"}
          </Badge>
        }
      />

      {availability.length === 0 ? (
        <Alert tone="warning" title="No working hours yet">
          Clients can&apos;t book until at least one day has hours. Add them, then switch on bookings.
        </Alert>
      ) : null}

      <div className="stagger grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            className="px-4 py-4 sm:px-6 sm:py-5"
            title={<IconTitle icon={Tag}>Prices &amp; bookings</IconTitle>}
            description="Per-minute rates clients see when they book."
          />
          <PracticeForm practice={practice} hasHours={availability.length > 0} />
        </Card>

        <Card>
          <CardHeader
            className="px-4 py-4 sm:px-6 sm:py-5"
            title={<IconTitle icon={Clock}>Working hours</IconTitle>}
            description="When clients can book. Also checked when you confirm a session."
          />
          <AvailabilityEditor timeZone={practice.timezone} initial={availability} />
        </Card>
      </div>
    </div>
  );
}
