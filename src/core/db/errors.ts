import { Prisma } from "@/generated/prisma/client";

/** Postgres SQLSTATE codes we translate into domain errors. */
const PG_EXCLUSION_VIOLATION = "23P01";

function pgCode(error: unknown): string | undefined {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const meta = error.meta as { code?: string; driverAdapterError?: { cause?: { originalCode?: string } } } | undefined;
    return meta?.driverAdapterError?.cause?.originalCode ?? meta?.code;
  }
  if (typeof error === "object" && error && "code" in error) return String((error as { code: unknown }).code);
  return undefined;
}

export function isUniqueViolation(error: unknown, field?: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return false;
  if (!field) return true;
  const target = (error.meta as { target?: string[] | string } | undefined)?.target;
  return Array.isArray(target) ? target.includes(field) : String(target ?? error.message).includes(field);
}

export function isExclusionViolation(error: unknown, constraint?: string): boolean {
  const matchesCode = pgCode(error) === PG_EXCLUSION_VIOLATION;
  const message = error instanceof Error ? error.message : "";
  const matchesName = constraint ? message.includes(constraint) : false;
  return matchesCode || matchesName;
}
