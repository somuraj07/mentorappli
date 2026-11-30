import type { Metadata } from "next";
import { Briefcase, CalendarDays, Mail, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ProfileForm } from "@/components/account/profile-form";
import { AvatarUploader } from "@/components/account/avatar-uploader";
import { formatDate } from "@/lib/format";
import { ageFrom, MIN_AGE, profileCompletion } from "@/modules/identity/domain/profile";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "My profile" };

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export default async function ProfilePage() {
  const actor = await requirePortal("USER");
  const user = await container().identity.users.findById(actor.id);
  if (!user) return null;

  const completion = profileCompletion(user);
  const age = user.dateOfBirth ? ageFrom(user.dateOfBirth) : null;
  const place = [user.city, user.state].filter(Boolean).join(", ");
  const now = new Date();
  const maxBirthDate = new Date(Date.UTC(now.getUTCFullYear() - MIN_AGE, now.getUTCMonth(), now.getUTCDate())).toISOString().slice(0, 10);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 sm:gap-5">
      {/* Identity card */}
      <section className="bg-banner gold-edge relative isolate overflow-hidden rounded-[24px] p-4 text-white shadow-[var(--shadow-pop)] sm:p-6">
        <span aria-hidden className="grain absolute inset-0 -z-10" />
        <span aria-hidden className="absolute -right-14 -top-14 -z-10 size-48 rounded-full border border-white/10" />
        <span aria-hidden className="absolute -right-2 -top-2 -z-10 size-28 rounded-full border border-white/10" />
        <div className="flex items-center gap-4">
          <AvatarUploader name={user.name} src={user.avatarUrl} />
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-gold-light">My profile</p>
            <h1 className="truncate font-display text-[24px] font-medium leading-tight sm:text-[30px]">{user.name}</h1>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] text-white/75">
              <Mail className="size-3.5 shrink-0" /> {user.email}
            </p>
          </div>
        </div>

        <ul className="mt-4 flex flex-wrap gap-1.5 text-[12px]">
          {age !== null ? <Chip icon={CalendarDays}>{age} years</Chip> : null}
          {user.gender ? <Chip>{user.gender}</Chip> : null}
          {user.profession ? <Chip icon={Briefcase}>{user.profession}</Chip> : null}
          {place ? <Chip icon={MapPin}>{place}</Chip> : null}
          <Chip>Member since {formatDate(user.createdAt, user.timezone)}</Chip>
        </ul>

        <div className="mt-4 rounded-[14px] bg-white/10 p-3">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-medium">Profile {completion}% complete</span>
            <span className="text-white/70">{completion < 100 ? "A few details help your mentor prepare" : "All set"}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#c3a165,#e8d3a6)]" style={{ width: `${completion}%` }} />
          </div>
        </div>
      </section>

      <ProfileForm
        maxBirthDate={maxBirthDate}
        values={{
          name: user.name,
          phone: user.phone ?? "",
          dateOfBirth: iso(user.dateOfBirth),
          gender: user.gender ?? "",
          religion: user.religion ?? "",
          profession: user.profession ?? "",
          addressLine: user.addressLine ?? "",
          city: user.city ?? "",
          state: user.state ?? "",
          postalCode: user.postalCode ?? "",
          country: user.country ?? "",
        }}
      />

      <p className="flex items-start gap-2 px-1 pb-4 text-[12.5px] leading-relaxed text-ink-3">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent" />
        <span>
          Every field except your name is optional. Deleting your account erases all of it. Manage your data in{" "}
          <Link href="/settings" className="text-accent-strong underline">
            Settings &amp; privacy
          </Link>
          .
        </span>
      </p>
    </div>
  );
}

function Chip({ icon: Icon, children }: { icon?: typeof Mail; children: React.ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
      {Icon ? <Icon className="size-3.5 text-gold-light" /> : null}
      {children}
    </li>
  );
}
