import "server-only";
import { CacheKeys, cached, invalidate } from "@/core/cache/app-cache";
import type { User } from "../domain/user";

/** The fields a request needs about who is signed in. JSON-safe, so it can live in Redis. */
export type CachedActor = Pick<User, "id" | "name" | "email" | "role" | "timezone" | "isActive">;

/**
 * Every page and action resolves the session to a user row before it can query
 * anything else; with a remote database that lookup is a full round trip in
 * front of every navigation. This keeps it in memory + Redis for a minute.
 *
 * Writes through PrismaUserRepository call forgetUser, which clears memory here
 * and the Redis copy for every instance (others drop their memory copy within
 * 15s, see app-cache.ts), so suspensions still bite almost at once.
 */
export function cachedActor(id: string, load: (id: string) => Promise<User | null>): Promise<CachedActor | null> {
  return cached(CacheKeys.actor(id), 60, async () => {
    const u = await load(id);
    return u ? { id: u.id, name: u.name, email: u.email, role: u.role, timezone: u.timezone, isActive: u.isActive } : null;
  });
}

export function forgetUser(id: string) {
  return invalidate(CacheKeys.actor(id), CacheKeys.bell(id), CacheKeys.menu(id));
}
