import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/core/config/env";

function createClient() {
  // The transaction pooler multiplexes many queries. A page that fires them
  // all at once (the admin overview does) fills a small pool, and Prisma
  // abandons a $transaction after 2s with P2028. A wider pool and a longer
  // wait keep real transactions (booking, working hours) from doing that.
  const adapter = new PrismaPg({
    connectionString: env().DATABASE_URL,
    max: 20,
    connectionTimeoutMillis: 15_000,
    // Opening a connection to the remote pooler costs ~0.9s (TCP + TLS + auth),
    // against ~0.18s for a query. pg's default closes idle connections after
    // 10s, so anyone who paused between clicks paid that again. Keep them warm.
    idleTimeoutMillis: 5 * 60_000,
    keepAlive: true,
  });
  return new PrismaClient({
    adapter,
    transactionOptions: { maxWait: 15_000, timeout: 20_000 },
    log: env().NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

// Reuse one client across hot reloads in dev so we don't exhaust the pooler.
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export function db() {
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}

export type Db = ReturnType<typeof db>;
export type Tx = Parameters<Parameters<Db["$transaction"]>[0]>[0];
