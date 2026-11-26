"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useActionForm } from "@/components/ui/use-action-form";
import { register, startGoogleSignIn } from "@/modules/identity/presentation/actions";
import {
  AuthField,
  AuthInput,
  emailRule,
  FormAlert,
  GoogleSignIn,
  OrDivider,
  PasswordInput,
  SubmitButton,
  textLink,
  useInlineValidation,
} from "./auth-controls";

const rules = {
  name: (v: string) => (v.trim() ? undefined : "Enter your name"),
  email: emailRule,
  password: (v: string) =>
    !v ? "Choose a password" : v.length < 8 ? `Use at least 8 characters (${8 - v.length} more)` : undefined,
};

export function RegisterForm({ callbackUrl, googleEnabled }: { callbackUrl?: string; googleEnabled: boolean }) {
  const { onSubmit, pending, fieldError, failure } = useActionForm(register, { inlineErrors: true });
  const { bind, validateForm, errorFor } = useInlineValidation(rules);
  // Captured from the browser so every time we show is in the client's own zone.
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  useEffect(() => setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!validateForm(event.currentTarget)) return event.preventDefault();
    onSubmit(event);
  };

  return (
    <div className="mt-8">
      <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
        <input type="hidden" name="timezone" value={timezone} />
        {callbackUrl ? <input type="hidden" name="callbackUrl" value={callbackUrl} /> : null}
        {failure && !pending ? <FormAlert>{failure}</FormAlert> : null}

        <AuthField label="Full name" error={errorFor("name", fieldError("name"))}>
          {(p) => <AuthInput {...p} {...bind("name")} name="name" autoComplete="name" autoFocus required />}
        </AuthField>

        <AuthField label="Email" error={errorFor("email", fieldError("email"))}>
          {(p) => (
            <AuthInput
              {...p}
              {...bind("email")}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          )}
        </AuthField>

        <AuthField
          label={
            <>
              Phone <span className="font-normal text-ink-muted">(optional)</span>
            </>
          }
          hint="Only used if we need to reach you about a session."
          error={fieldError("phone")}
        >
          {(p) => <AuthInput {...p} name="phone" type="tel" autoComplete="tel" />}
        </AuthField>

        <AuthField label="Password" hint="At least 8 characters." error={errorFor("password", fieldError("password"))}>
          {(p) => <PasswordInput {...p} {...bind("password")} name="password" autoComplete="new-password" required minLength={8} />}
        </AuthField>

        <div className="flex flex-col gap-1.5">
          <label className="flex items-start gap-3 text-[14px] leading-snug text-ink">
            <input
              type="checkbox"
              name="acceptTerms"
              required
              aria-invalid={fieldError("acceptTerms") ? true : undefined}
              aria-describedby={fieldError("acceptTerms") ? "acceptTerms-error" : undefined}
              className="mt-0.5 size-[18px] shrink-0 rounded accent-[var(--color-accent)]"
            />
            <span>
              I&apos;m 18 or older and I agree to the{" "}
              <Link href="/legal/terms" target="_blank" className={textLink}>
                Terms of service
              </Link>{" "}
              and{" "}
              <Link href="/legal/privacy" target="_blank" className={textLink}>
                Privacy policy
              </Link>
              .
            </span>
          </label>
          {fieldError("acceptTerms") ? (
            <p id="acceptTerms-error" role="alert" className="pl-[30px] text-[13px] text-danger">
              {fieldError("acceptTerms")}
            </p>
          ) : null}
        </div>

        <SubmitButton pending={pending} pendingLabel="Creating account…">
          Create account
        </SubmitButton>

        <p className="-mt-2 text-[13px] text-ink-muted">Times will be shown in {timezone.replaceAll("_", " ")}.</p>
      </form>

      {googleEnabled ? (
        <>
          <OrDivider />
          <GoogleSignIn action={startGoogleSignIn} callbackUrl={callbackUrl} />
        </>
      ) : null}
    </div>
  );
}
