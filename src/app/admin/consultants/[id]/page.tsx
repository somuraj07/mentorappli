import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AvailabilityEditor } from "@/components/admin/availability-editor";
import { ConsultantForm } from "@/components/admin/consultant-form";
import { MentorLoginCard } from "@/components/admin/mentor-login-card";
import { Alert, Avatar, Badge, Card, CardHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Mentor" };

export default async function ConsultantAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  await requirePortal("SUPER_ADMIN");
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const consultant = await container().consultants.repo.findById(id);
  if (!consultant) notFound();
  const login = consultant.userId ? await container().identity.users.findById(consultant.userId) : null;

  const { availability, ...profile } = consultant;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <Link href="/admin/consultants" className="inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink">
        <ChevronLeft className="size-3.5" /> Mentors
      </Link>

      <header className="flex items-center gap-4">
        <Avatar name={consultant.name} src={consultant.avatarUrl} size={52} />
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em]">{consultant.name}</h1>
            <Badge tone={consultant.isActive ? "success" : "neutral"}>{consultant.isActive ? "Listed" : "Hidden"}</Badge>
          </div>
          <p className="text-sm text-ink-2">{consultant.headline}</p>
        </div>
        {consultant.isActive ? (
          <Link href={`/consultants/${consultant.slug}`} className="ml-auto hidden text-[13px] text-ink-2 hover:text-ink sm:block">
            /consultants/{consultant.slug}
          </Link>
        ) : null}
      </header>

      {created ? (
        <Alert tone="success" title="Mentor created">
          Set their working hours below. Clients can only pick times inside these hours.
        </Alert>
      ) : availability.length === 0 ? (
        <Alert tone="warning" title="No working hours yet">
          Clients can&apos;t book {consultant.name.split(" ")[0]} until at least one day has hours.
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <Card>
          <CardHeader title="Profile" />
          <div className="p-5">
            <ConsultantForm consultant={profile} />
          </div>
        </Card>

        <div className="flex flex-col gap-6 lg:self-start">
          <MentorLoginCard
            consultantId={consultant.id}
            mentorName={consultant.name}
            listed={consultant.isActive}
            login={login ? { id: login.id, email: login.email, isActive: login.isActive } : null}
          />
          <Card>
            <CardHeader title="Working hours" description="Used to offer slots and to check availability on confirm." />
            <AvailabilityEditor consultantId={consultant.id} timeZone={consultant.timezone} initial={availability} />
          </Card>
        </div>
      </div>
    </div>
  );
}
