import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { ConsultantForm } from "@/components/admin/consultant-form";
import { Card, CardHeader, PageHeader } from "@/components/ui/primitives";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "New mentor" };

export default async function NewConsultantPage() {
  await requirePortal("SUPER_ADMIN");
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/admin/consultants" className="inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink">
        <ChevronLeft className="size-3.5" /> Mentors
      </Link>
      <PageHeader title="New mentor" description="You'll set working hours on the next screen." />
      <Card>
        <CardHeader title="Profile" />
        <div className="p-5">
          <ConsultantForm />
        </div>
      </Card>
    </div>
  );
}
