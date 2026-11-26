"use client";

import type { FormEvent } from "react";
import { useActionForm } from "@/components/ui/use-action-form";
import { resetPassword } from "@/modules/identity/presentation/actions";
import { AuthField, FormAlert, PasswordInput, SubmitButton, useInlineValidation } from "./auth-controls";

const rules = {
  password: (v: string) =>
    !v ? "Choose a new password" : v.length < 8 ? `Use at least 8 characters (${8 - v.length} more)` : undefined,
};

export function ResetPasswordForm({ token }: { token: string }) {
  const { onSubmit, pending, fieldError, failure } = useActionForm(resetPassword, { inlineErrors: true });
  const { bind, validateForm, errorFor } = useInlineValidation(rules);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!validateForm(event.currentTarget)) return event.preventDefault();
    onSubmit(event);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6" noValidate>
      <input type="hidden" name="token" value={token} />
      {failure && !pending ? <FormAlert>{failure}</FormAlert> : null}
      <AuthField label="New password" hint="At least 8 characters." error={errorFor("password", fieldError("password"))}>
        {(p) => <PasswordInput {...p} {...bind("password")} name="password" autoComplete="new-password" autoFocus required minLength={8} />}
      </AuthField>
      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save and sign in
      </SubmitButton>
    </form>
  );
}
