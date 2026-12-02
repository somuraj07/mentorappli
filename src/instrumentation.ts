/**
 * Runs once when the server starts. Opens a few database connections up front
 * so the first pages don't each pay the ~1s connect to the remote pooler.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { db } = await import("@/core/db/prisma");
    const prisma = db();
    await Promise.all(Array.from({ length: 4 }, () => prisma.$queryRaw`SELECT 1`));
  } catch (error) {
    // Warm-up only; real requests will connect (and report errors) as usual.
    if (process.env.NODE_ENV === "development") console.warn("[warm-up] database warm-up skipped:", error);
  }
}
