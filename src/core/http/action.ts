import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { AppError, ValidationError, type ErrorCode, type FieldErrors } from "@/core/errors/app-error";
import { logger } from "@/core/logger";
import { requireActor, type Actor } from "@/modules/identity/presentation/guards";
import type { AccessLevel } from "@/modules/identity/domain/role";

export type ActionResult<T = void> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: { code: ErrorCode; message: string; fieldErrors?: FieldErrors } };

type Access = "public" | "authenticated" | AccessLevel;

interface ActionContext<A extends Access> {
  actor: A extends "public" ? Actor | null : Actor;
}

interface Definition<S extends z.ZodType, A extends Access> {
  input: S;
  access: A;
}

/**
 * The single entry point for every mutation coming from the browser.
 *
 *   input → authenticate → authorise → validate → use case → ActionResult
 *
 * It guarantees that a server action never leaks a stack trace, always
 * re-checks the caller's role (middleware is a UX convenience, not a security
 * boundary), and returns a discriminated union the UI can render without
 * try/catch. Next.js control-flow throws (redirect, notFound) pass through.
 */
export function defineAction<S extends z.ZodType, A extends Access, R>(
  definition: Definition<S, A>,
  handler: (input: z.infer<S>, ctx: ActionContext<A>) => Promise<R | { data: R; message: string }>,
) {
  return async (raw: FormData | Record<string, unknown>): Promise<ActionResult<R>> => {
    try {
      const actor =
        definition.access === "public"
          ? await requireActor({ optional: true })
          : definition.access === "authenticated"
            ? await requireActor({})
            : await requireActor({ access: definition.access as AccessLevel });

      const parsed = definition.input.safeParse(raw instanceof FormData ? formDataToObject(raw) : raw);
      if (!parsed.success) {
        throw new ValidationError("Please fix the highlighted fields.", z.flattenError(parsed.error).fieldErrors as FieldErrors);
      }

      const result = await handler(parsed.data, { actor } as ActionContext<A>);
      if (result && typeof result === "object" && "message" in result && "data" in result) {
        return { ok: true, data: result.data as R, message: result.message as string };
      }
      return { ok: true, data: result as R };
    } catch (error) {
      unstable_rethrow(error);
      return toFailure(error);
    }
  };
}

function toFailure(error: unknown): ActionResult<never> {
  if (error instanceof AppError && error.expose) {
    return {
      ok: false,
      error: {
        code: error.code,
        message: error.message,
        fieldErrors: error instanceof ValidationError ? error.fieldErrors : undefined,
      },
    };
  }

  const reference = crypto.randomUUID().slice(0, 8);
  logger.error("unhandled action error", { reference, error });
  return {
    ok: false,
    error: { code: "INTERNAL", message: `Something went wrong on our side. Reference: ${reference}` },
  };
}

/** Collapses FormData into a plain object; repeated keys become arrays. */
function formDataToObject(form: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of form.entries()) {
    if (key.startsWith("$ACTION")) continue;
    if (key in out) {
      const existing = out[key];
      out[key] = Array.isArray(existing) ? [...existing, value] : [existing, value];
    } else {
      out[key] = value;
    }
  }
  return out;
}
