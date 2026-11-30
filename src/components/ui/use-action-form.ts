"use client";

import { unstable_rethrow } from "next/navigation";
import { useCallback, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/core/http/action";

type ServerAction<R> = (input: FormData) => Promise<ActionResult<R>>;

/**
 * Binds a `defineAction` server action to a <form>.
 *
 * We submit via onSubmit + transition rather than <form action> so React 19
 * doesn't reset the form after a failed submission — users keep what they typed.
 * Success messages and non-field errors surface as toasts; field errors are
 * returned for inline display.
 */
export function useActionForm<R>(
  action: ServerAction<R>,
  options: {
    onSuccess?: (data: R) => void;
    resetOnSuccess?: boolean;
    /** Render non-field errors inline (via `failure`) instead of as a toast. */
    inlineErrors?: boolean;
  } = {},
) {
  const [result, setResult] = useState<ActionResult<R> | null>(null);
  const [pending, startTransition] = useTransition();

  const onSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);

      startTransition(async () => {
        let next: ActionResult<R>;
        try {
          next = await action(data);
        } catch (error) {
          // redirect() / notFound() in a server action arrive here as thrown control-flow
          // errors; Next performs the navigation only if they keep propagating.
          unstable_rethrow(error);
          // Otherwise: the dev server was restarted, so this tab is calling an action id it no longer has.
          next = {
            ok: false,
            error: { code: "INTERNAL", message: "This page is out of date. Refresh it, then try again." },
          };
        }
        setResult(next);

        if (next.ok) {
          if (next.message) toast.success(next.message);
          if (options.resetOnSuccess) form.reset();
          options.onSuccess?.(next.data);
        } else if (!options.inlineErrors && (!next.error.fieldErrors || Object.keys(next.error.fieldErrors).length === 0)) {
          toast.error(next.error.message);
        }
      });
    },
    [action, options],
  );

  const fieldError = (name: string) =>
    result && !result.ok ? result.error.fieldErrors?.[name]?.[0] : undefined;

  const formError = result && !result.ok && result.error.fieldErrors ? result.error.message : undefined;

  /** A failure that isn't tied to one field (wrong password, expired link). */
  const failure =
    result && !result.ok && (!result.error.fieldErrors || Object.keys(result.error.fieldErrors).length === 0)
      ? result.error.message
      : undefined;

  return { onSubmit, pending, result, fieldError, formError, failure };
}
