import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountDialog } from "@/components/account/delete-account-dialog";
import { Card, CardHeader, Detail, PageHeader } from "@/components/ui/primitives";
import { BUSINESS } from "@/config/business";
import { formatDate } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const actor = await requirePortal("USER");
  const user = await container().identity.users.findById(actor.id);
  if (!user) return null;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <PageHeader title="Settings" description="Your account details, your data and your privacy choices." />

      <Card>
        <CardHeader title="What we hold about you" description="Everything below is used only to run your sessions." />
        <dl className="divide-y divide-line px-5">
          <Detail label="Name">{user.name}</Detail>
          <Detail label="Email">{user.email}</Detail>
          <Detail label="Phone">{user.phone ?? <span className="text-ink-3">Not given</span>}</Detail>
          <Detail label="Timezone">{user.timezone.replace(/_/g, " ")}</Detail>
          <Detail label="Member since">{formatDate(user.createdAt, user.timezone)}</Detail>
        </dl>
        <p className="border-t border-line px-5 py-4 text-[13px] text-ink-2">
          Plus your bookings, session chats and payments, which you can see under <Link href="/appointments" className="text-accent-strong underline">My sessions</Link>.
          For a full copy or a correction, email{" "}
          <a href={`mailto:${BUSINESS.supportEmail}`} className="text-accent-strong underline">{BUSINESS.supportEmail}</a>. Details in our{" "}
          <Link href="/legal/privacy" className="text-accent-strong underline">privacy policy</Link>.
        </p>
      </Card>

      <Card>
        <CardHeader title="Delete account" description="Erases your personal details. Cancel any open sessions first; paid ones are refunded." />
        <div className="px-5 pb-5">
          <DeleteAccountDialog />
        </div>
      </Card>
    </div>
  );
}
