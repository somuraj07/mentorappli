"use client";

import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import type { Consultant } from "@/modules/consultants/domain/consultant";
import { CategoryPicker } from "./category-picker";
import { PhotoPicker } from "./photo-picker";
import { saveConsultant } from "@/modules/consultants/presentation/actions";

const COMMON_ZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
];

export function ConsultantForm({ consultant }: { consultant?: Consultant }) {
  const { onSubmit, pending, fieldError } = useActionForm(saveConsultant);
  const zones = consultant && !COMMON_ZONES.includes(consultant.timezone) ? [consultant.timezone, ...COMMON_ZONES] : COMMON_ZONES;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      {consultant ? <input type="hidden" name="id" value={consultant.id} /> : null}

      <PhotoPicker name="photo" currentUrl={consultant?.avatarUrl ?? null} error={fieldError("photo")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" error={fieldError("name")}>
          {(p) => <Input {...p} name="name" defaultValue={consultant?.name} required maxLength={80} />}
        </Field>
        <Field label="Headline" hint="One line clients see on the card." error={fieldError("headline")}>
          {(p) => (
            <Input {...p} name="headline" defaultValue={consultant?.headline} maxLength={120} placeholder="Former MLA campaign strategist" required />
          )}
        </Field>
      </div>

      <Field label="Bio" hint="Separate paragraphs with a blank line." error={fieldError("bio")}>
        {(p) => <Textarea {...p} name="bio" rows={6} defaultValue={consultant?.bio} maxLength={3000} required />}
      </Field>

      <CategoryPicker name="expertise" initial={consultant?.expertise ?? []} error={fieldError("expertise")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Chat price (₹ per minute)" error={fieldError("chatRateRupees")}>
          {(p) => (
            <Input {...p} name="chatRateRupees" type="number" inputMode="numeric" min={0} step={1} defaultValue={consultant ? consultant.chatRate / 100 : 20} required />
          )}
        </Field>
        <Field label="Call price (₹ per minute)" error={fieldError("callRateRupees")}>
          {(p) => (
            <Input {...p} name="callRateRupees" type="number" inputMode="numeric" min={0} step={1} defaultValue={consultant ? consultant.callRate / 100 : 30} required />
          )}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Languages" hint="Comma separated." error={fieldError("languages")}>
          {(p) => <Input {...p} name="languages" defaultValue={consultant?.languages.join(", ") ?? "English, Hindi"} required />}
        </Field>
        <Field label="Years of experience" error={fieldError("yearsExperience")}>
          {(p) => <Input {...p} name="yearsExperience" type="number" inputMode="numeric" min={0} max={70} defaultValue={consultant?.yearsExperience ?? 5} required />}
        </Field>
        <Field label="Timezone" hint="Working hours are in this zone." error={fieldError("timezone")}>
          {(p) => (
            <Select {...p} name="timezone" defaultValue={consultant?.timezone ?? "Asia/Kolkata"}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <Checkbox
        name="isActive"
        defaultChecked={consultant?.isActive ?? true}
        label={
          <span>
            Listed for booking
            <span className="block text-[12.5px] text-ink-3">Hidden mentors keep existing sessions but can&apos;t receive new requests.</span>
          </span>
        }
      />

      <div className="flex justify-end border-t border-line pt-5">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : consultant ? "Save profile" : "Create mentor"}
        </Button>
      </div>
    </form>
  );
}
