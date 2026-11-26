"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useActionForm } from "@/components/ui/use-action-form";
import { login, startGoogleSignIn } from "@/modules/identity/presentation/actions";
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
  email: emailRule,
  password: (v: string) => (v ? undefined : "Enter your password"),
};

export function LoginForm({ callbackUrl, googleEnabled }: { callbackUrl?: string; googleEnabled: boolean }) {
  const { onSubmit, pending, fieldError, failure } = useActionForm(login, { inlineErrors: true });
  const { bind, validateForm, errorFor } = useInlineValidation(rules);
  // Carried to the reset page so the address doesn't have to be typed twice.
  const [email, setEmail] = useState("");
  const forgotHref = email.trim() ? `/forgot-password?email=${encodeURIComponent(email.trim())}` : "/forgot-password";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!validateForm(event.currentTarget)) return event.preventDefault();
    onSubmit(event);
  };

  const emailField = bind("email");

  return (
    <div className="mt-8">
      <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
        {callbackUrl ? <input type="hidden" name="callbackUrl" value={callbackUrl} /> : null}
        {failure && !pending ? <FormAlert>{failure}</FormAlert> : null}

        <AuthField label="Email" error={errorFor("email", fieldError("email"))}>
          {(p) => (
            <AuthInput
              {...p}
              {...emailField}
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

        <AuthField
          label="Password"
          aside={
            <Link href={forgotHref} className={textLink}>
              Forgot password?
            </Link>
          }
          error={errorFor("password", fieldError("password"))}
        >
          {(p) => <PasswordInput {...p} {...bind("password")} name="password" autoComplete="current-password" required />}
        </AuthField>

        <SubmitButton pending={pending} pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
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
