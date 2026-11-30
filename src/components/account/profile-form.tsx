"use client";

import { Briefcase, Lock, MapPin, UserRound, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import { GENDERS, RELIGIONS } from "@/modules/identity/domain/profile";
import { updateMyProfile } from "@/modules/identity/presentation/actions";

export interface ProfileFormValues {
  name: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  religion: string;
  profession: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

function Group({ icon: Icon, title, note, children }: { icon: LucideIcon; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[20px] border border-line bg-surface/85 p-4 shadow-[var(--shadow-card)] sm:p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-gold/40 bg-gold-soft/60 text-gold-ink">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-[18px] font-medium leading-tight">{title}</h2>
          {note ? <p className="mt-0.5 text-[12.5px] text-ink-3">{note}</p> : null}
        </div>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

/** The client's own profile, in three short groups. Only the name is required. */
export function ProfileForm({ values, maxBirthDate }: { values: ProfileFormValues; maxBirthDate: string }) {
  const { onSubmit, pending, fieldError } = useActionForm(updateMyProfile);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 sm:gap-4">
      <Group icon={UserRound} title="About you" note="Helps your mentor understand where you're coming from.">
        <Field label="Full name" error={fieldError("name")}>
          {(p) => <Input {...p} name="name" defaultValue={values.name} autoComplete="name" required />}
        </Field>
        <Field label="Date of birth" hint="We show your age, never the date." error={fieldError("dateOfBirth")}>
          {(p) => <Input {...p} name="dateOfBirth" type="date" max={maxBirthDate} defaultValue={values.dateOfBirth} autoComplete="bday" />}
        </Field>
        <Field label="Gender" error={fieldError("gender")}>
          {(p) => (
            <Select {...p} name="gender" defaultValue={values.gender}>
              <option value="">Select</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field
          label="Religion (optional)"
          hint={
            <span className="inline-flex items-center gap-1">
              <Lock className="size-3" /> Private: only your mentor sees this.
            </span>
          }
          error={fieldError("religion")}
        >
          {(p) => (
            <Select {...p} name="religion" defaultValue={values.religion}>
              <option value="">Select</option>
              {RELIGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </Group>

      <Group icon={Briefcase} title="Work">
        <Field label="Profession" error={fieldError("profession")}>
          {(p) => <Input {...p} name="profession" defaultValue={values.profession} placeholder="e.g. Founder, Teacher, Civil servant" autoComplete="organization-title" />}
        </Field>
        <Field label="Phone" error={fieldError("phone")}>
          {(p) => <Input {...p} name="phone" type="tel" inputMode="tel" defaultValue={values.phone} placeholder="+91 98765 43210" autoComplete="tel" />}
        </Field>
      </Group>

      <Group icon={MapPin} title="Address" note="Used only for invoices and to know your local context.">
        <div className="sm:col-span-2">
          <Field label="Street address" error={fieldError("addressLine")}>
            {(p) => <Input {...p} name="addressLine" defaultValue={values.addressLine} placeholder="House, street, area" autoComplete="street-address" />}
          </Field>
        </div>
        <Field label="City" error={fieldError("city")}>
          {(p) => <Input {...p} name="city" defaultValue={values.city} autoComplete="address-level2" />}
        </Field>
        <Field label="State" error={fieldError("state")}>
          {(p) => <Input {...p} name="state" defaultValue={values.state} autoComplete="address-level1" />}
        </Field>
        <Field label="PIN code" error={fieldError("postalCode")}>
          {(p) => <Input {...p} name="postalCode" inputMode="numeric" defaultValue={values.postalCode} autoComplete="postal-code" />}
        </Field>
        <Field label="Country" error={fieldError("country")}>
          {(p) => <Input {...p} name="country" defaultValue={values.country || "India"} autoComplete="country-name" />}
        </Field>
      </Group>

      <div className="sticky bottom-[calc(96px+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-3 rounded-[18px] border border-gold/30 bg-surface/95 p-3 shadow-[0_14px_30px_-16px_rgb(15_40_20/0.45)] backdrop-blur-md md:bottom-4">
        <p className="text-[12.5px] text-ink-3">Only you and your mentor can see your profile.</p>
        <Button type="submit" disabled={pending} className="rounded-full px-6">
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
