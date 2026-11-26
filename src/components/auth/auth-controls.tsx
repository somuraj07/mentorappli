"use client";

import { CircleAlert, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type FocusEvent,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";

/*
 * Controls for the sign-in screens. One radius (12px), spacing on an 8px grid,
 * and the app's green. Focus rings use the deep green so they clear 3:1.
 */

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper-warm";

const fieldStyles = cn(
  "h-12 w-full rounded-[12px] border border-field-line bg-field px-4 text-[15px] text-ink placeholder:text-ink-muted",
  "transition-[border-color,box-shadow] duration-150 hover:border-ink",
  focusRing,
  "aria-[invalid=true]:border-danger-ink aria-[invalid=true]:focus-visible:ring-danger-ink",
);

const buttonBase = cn(
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-[12px] text-[15px] font-semibold",
  "transition-[background-color,border-color,transform] duration-150 active:translate-y-px",
  "disabled:cursor-progress disabled:active:translate-y-0",
  focusRing,
);

export const authButton = {
  primary: cn(buttonBase, "bg-primary text-on-primary hover:bg-accent-deep active:bg-accent-deep disabled:bg-primary/60"),
  secondary: cn(
    buttonBase,
    "border border-field-line bg-field text-ink hover:border-ink hover:bg-sunken active:bg-raised disabled:bg-field",
  ),
};

export const textLink = cn(
  "rounded-[4px] font-medium text-accent-ink underline decoration-accent-ink/40 underline-offset-4",
  "transition-colors hover:decoration-accent-ink",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink",
);

export function AuthHeading({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header>
      <h1 className="font-heading text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink sm:text-[32px]">
        {title}
      </h1>
      {children ? <p className="mt-2 text-[15px] leading-6 text-ink-muted">{children}</p> : null}
    </header>
  );
}

interface FieldControlProps {
  id: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

export function AuthField({
  label,
  aside,
  hint,
  error,
  children,
}: {
  label: ReactNode;
  /** Sits on the label's line, right-aligned (e.g. "Forgot password?"). */
  aside?: ReactNode;
  hint?: ReactNode;
  error?: string;
  children: (props: FieldControlProps) => ReactNode;
}) {
  const id = useId();
  const messageId = `${id}-message`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {aside ? <span className="text-sm">{aside}</span> : null}
      </div>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? messageId : undefined,
      })}
      {error ? (
        <p id={messageId} className="flex items-start gap-2 text-[13px] leading-5 text-danger-ink">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-[13px] leading-5 text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const AuthInput = forwardRef<HTMLInputElement, ComponentProps<"input">>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(fieldStyles, className)} {...props} />
));
AuthInput.displayName = "AuthInput";

export const PasswordInput = forwardRef<HTMLInputElement, Omit<ComponentProps<"input">, "type">>(
  ({ className, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <div className="relative">
        <AuthInput ref={ref} type={visible ? "text" : "password"} className={cn("pr-14", className)} {...props} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          aria-controls={props.id}
          className={cn(
            "absolute right-1 top-1 inline-flex size-10 items-center justify-center rounded-[8px] text-ink-muted",
            "transition-colors hover:bg-sunken hover:text-ink active:bg-raised",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink",
          )}
        >
          {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";

function Spinner() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-4 animate-spin">
      <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M14.5 8A6.5 6.5 0 0 0 8 1.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SubmitButton({ pending, children, pendingLabel }: { pending: boolean; children: ReactNode; pendingLabel: string }) {
  return (
    <button type="submit" disabled={pending} aria-busy={pending || undefined} className={authButton.primary}>
      {pending ? (
        <>
          <Spinner />
          <span role="status">{pendingLabel}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Non-field failure (wrong password, expired link), announced when it appears. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-[10px] border border-danger-ink/30 bg-[#fbefeb] px-4 py-3 text-sm leading-5 text-danger-ink"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-4 text-[13px] text-ink-muted">
      <span aria-hidden className="h-px flex-1 bg-[#e3ddd4]" />
      or
      <span aria-hidden className="h-px flex-1 bg-[#e3ddd4]" />
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden className="size-[18px]">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A8.97 8.97 0 0 0 9 0 9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z" />
    </svg>
  );
}

function GoogleSubmit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending || undefined} className={authButton.secondary}>
      {pending ? <Spinner /> : <GoogleMark />}
      {pending ? <span role="status">Opening Google…</span> : "Continue with Google"}
    </button>
  );
}

/** Secondary sign-in. Sends the browser's timezone along for accounts created through Google. */
export function GoogleSignIn({ action, callbackUrl }: { action: (form: FormData) => Promise<void>; callbackUrl?: string }) {
  const [timezone, setTimezone] = useState("");
  useEffect(() => setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  return (
    <form action={action}>
      <input type="hidden" name="timezone" value={timezone} />
      {callbackUrl ? <input type="hidden" name="callbackUrl" value={callbackUrl} /> : null}
      <GoogleSubmit />
      <p className="mt-3 text-center text-[12.5px] leading-relaxed text-ink-muted">
        New here? By continuing with Google you confirm you&apos;re 18 or older and agree to our{" "}
        <Link href="/legal/terms" target="_blank" className={textLink}>
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/legal/privacy" target="_blank" className={textLink}>
          Privacy policy
        </Link>
        .
      </p>
    </form>
  );
}

export function AuthFooterLink({ prompt, href, children }: { prompt: string; href: string; children: ReactNode }) {
  return (
    <p className="mt-8 text-sm text-ink-muted">
      {prompt}{" "}
      <Link href={href} className={textLink}>
        {children}
      </Link>
    </p>
  );
}

type Rules = Record<string, (value: string) => string | undefined>;

/**
 * Inline validation without nagging: a field is checked when it loses focus
 * with something typed in it, re-checked as it's corrected, and every field
 * is checked on submit (focusing the first problem). A server error for a
 * field hides once the user edits that field.
 */
export function useInlineValidation(rules: Rules) {
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [edited, setEdited] = useState<Record<string, boolean>>({});

  const check = useCallback((name: string, value: string) => rules[name]?.(value), [rules]);

  const bind = (name: string) => ({
    onBlur: (e: FocusEvent<HTMLInputElement>) => {
      const value = e.currentTarget.value;
      if (!value && !shown[name]) return;
      setShown((s) => ({ ...s, [name]: true }));
      setErrors((x) => ({ ...x, [name]: check(name, value) }));
    },
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const value = e.currentTarget.value;
      setEdited((s) => ({ ...s, [name]: true }));
      if (shown[name]) setErrors((x) => ({ ...x, [name]: check(name, value) }));
    },
  });

  /** Call from onSubmit. Returns false (and focuses the first bad field) when something is wrong. */
  const validateForm = (form: HTMLFormElement) => {
    const next: Record<string, string | undefined> = {};
    let first: HTMLInputElement | null = null;
    for (const name of Object.keys(rules)) {
      const el = form.elements.namedItem(name) as HTMLInputElement | null;
      next[name] = check(name, el?.value ?? "");
      if (next[name] && !first) first = el;
    }
    setErrors(next);
    setShown(Object.fromEntries(Object.keys(rules).map((n) => [n, true])));
    setEdited({});
    first?.focus();
    return first === null;
  };

  const errorFor = (name: string, serverError?: string) => errors[name] ?? (edited[name] ? undefined : serverError);

  return { bind, validateForm, errorFor };
}

export const emailRule = (value: string) =>
  !value.trim() ? "Enter your email" : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? undefined : "Enter a valid email, like name@example.com";
