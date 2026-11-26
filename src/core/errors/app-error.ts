/**
 * Error taxonomy shared by every layer.
 *
 * Domain and application code throw these; the presentation boundary
 * (src/core/http/action.ts, route handlers, error.tsx) is the only place that
 * turns them into user-facing responses. Anything that is not an AppError is
 * treated as a bug: logged with full detail, shown to the user generically.
 */

export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INVALID_STATE"
  | "INTERNAL";

export type FieldErrors = Record<string, string[]>;

export abstract class AppError extends Error {
  abstract readonly code: ErrorCode;
  /** Whether `message` is safe to show to end users. */
  readonly expose: boolean = true;

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  readonly code = "VALIDATION";
  constructor(
    message: string,
    readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
  }
}

export class UnauthenticatedError extends AppError {
  readonly code = "UNAUTHENTICATED";
  constructor(message = "Please sign in to continue.") {
    super(message);
  }
}

export class ForbiddenError extends AppError {
  readonly code = "FORBIDDEN";
  constructor(message = "You don't have access to this.") {
    super(message);
  }
}

export class NotFoundError extends AppError {
  readonly code = "NOT_FOUND";
  constructor(resource: string) {
    super(`${resource} not found.`);
  }
}

export class ConflictError extends AppError {
  readonly code = "CONFLICT";
}

/** An aggregate was asked to make a transition its current state forbids. */
export class InvalidStateError extends AppError {
  readonly code = "INVALID_STATE";
}

/** Another writer changed the record between our read and our write. */
export class ConcurrencyError extends ConflictError {
  constructor() {
    super("This record was changed by someone else. Refresh and try again.");
  }
}

export const isAppError = (error: unknown): error is AppError => error instanceof AppError;
