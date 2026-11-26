import type { Metadata } from "next";
import { AvailabilityEditor } from "@/components/admin/availability-editor";
import { ListingToggle } from "@/components/mentor/listing-toggle";
import { MentorProfileForm } from "@/components/mentor/mentor-profile-form";
import { Avatar, Badge, Card, CardHeader, Detail } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Profile" };

export default async function MentorProfilePage() {
  const actor = await requirePortal("MENTOR");
  const profile = await container().consultants.repo.findById(actor.consultantId!);
  if (!profile) return null;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-center gap-4">
        <Avatar name={profile.name} src={profile.avatarUrl} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em]">{profile.name}</h1>
            {profile.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="warning">Not active</Badge>}
          </div>
          <p className="text-sm text-ink-2">{profile.headline}</p>
        </div>
        <ListingToggle listed={profile.isActive} />
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <Card>
          <CardHeader title="About you" description="What clients read before booking." />
          <div className="p-5">
            <MentorProfileForm profile={profile} />
          </div>
        </Card>

        <div className="flex flex-col gap-6 lg:self-start">
          <Card>
            <CardHeader title="Working hours" description="Clients can only book inside these hours." />
            <AvailabilityEditor consultantId={profile.id} timeZone={profile.timezone} initial={profile.availability} />
          </Card>
          <Card>
            <CardHeader title="Pricing" description="Set by the business. Contact the super admin to change it." />
            <dl className="divide-y divide-line px-5">
              <Detail label="Chat">{formatMoney(profile.chatRate)}/min</Detail>
              <Detail label="Call">{formatMoney(profile.callRate)}/min</Detail>
              <Detail label="Timezone">{profile.timezone.replace(/_/g, " ")}</Detail>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
