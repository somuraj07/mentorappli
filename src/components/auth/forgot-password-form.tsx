"use client";

import { MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useActionForm } from "@/components/ui/use-action-form";
import { requestPasswordReset } from "@/modules/identity/presentation/actions";
import { AuthField, AuthHeading, AuthInput, emailRule, FormAlert, SubmitButton, useInlineValidation } from "./auth-controls";

const rules = { email: emailRule };

export function ForgotPasswordForm({ initialEmail }: { initialEmail?: string }) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [email, setEmail] = useState(initialEmail ?? "");
  const { onSubmit, pending, fieldError, failure } = useActionForm(requestPasswordReset, {
    inlineErrors: true,
    onSuccess: () => setSentTo(email.trim()),
  });
  const { bind, validateForm, errorFor } = useInlineValidation(rules);

  if (sentTo) {
    return (
      <div>
        <span className="mb-6 inline-flex size-12 items-center justify-center rounded-[10px] bg-accent-soft text-accent-ink">
          <MailCheck aria-hidden className="size-6" />
        </span>
        <AuthHeading title="Check your inbox">
          If an account exists for <span className="font-medium text-ink">{sentTo}</span>, we&apos;ve sent it a link to choose a new
          password. The link works once and expires in an hour.
        </AuthHeading>
        <p className="mt-6 text-sm leading-6 text-ink-muted">
          Nothing after a few minutes? Check your spam folder, or{" "}
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="rounded-[4px] font-medium text-accent-ink underline decoration-accent-ink/40 underline-offset-4 hover:decoration-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
          >
            try a different email
          </button>
          .
        </p>
      </div>
    );
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!validateForm(event.currentTarget)) return event.preventDefault();
    onSubmit(event);
  };
  const emailField = bind("email");

  return (
    <>
      <AuthHeading title="Reset your password">Enter the email you signed up with. We&apos;ll send you a link to choose a new one.</AuthHeading>
      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6" noValidate>
        {failure && !pending ? <FormAlert>{failure}</FormAlert> : null}
        <AuthField label="Email" error={errorFor("email", fieldError("email"))}>
          {(p) => (
            <AuthInput
              {...p}
              {...emailField}
              value={email}
              onChange={(e) => {
                emailField.onChange(e);
                setEmail(e.currentTarget.value);
              }}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              required
            />
          )}
        </AuthField>
        <SubmitButton pending={pending} pendingLabel="Sending link…">
          Email me a reset link
        </SubmitButton>
      </form>
    </>
  );
}
