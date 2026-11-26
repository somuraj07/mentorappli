"use client";

import { CategoryPicker } from "@/components/admin/category-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import { saveMyProfile } from "@/modules/consultants/presentation/actions";

export function MentorProfileForm({ profile }: { profile: { headline: string; bio: string; expertise: string[]; languages: string[] } }) {
  const { onSubmit, pending, fieldError } = useActionForm(saveMyProfile);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Field label="Headline" hint="One line clients see on your card." error={fieldError("headline")}>
        {(p) => <Input {...p} name="headline" defaultValue={profile.headline} maxLength={120} required />}
      </Field>
      <Field label="Bio" hint="Separate paragraphs with a blank line." error={fieldError("bio")}>
        {(p) => <Textarea {...p} name="bio" rows={6} defaultValue={profile.bio} maxLength={3000} required />}
      </Field>
      <CategoryPicker name="expertise" initial={profile.expertise} error={fieldError("expertise")} />
      <Field label="Languages" hint="Comma separated." error={fieldError("languages")}>
        {(p) => <Input {...p} name="languages" defaultValue={profile.languages.join(", ")} required />}
      </Field>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
