import "server-only";
import { createCache, MemoryCache, remember, type Cache } from "./cache";

/**
 * Two layers in front of the database:
 *
 *   L1  this server's memory: answers in ~0 ms.
 *   L2  Redis (Upstash) when configured: shared by every server instance, and
 *       where invalidations land, so one instance's write reaches the others.
 *
 * A value read from Redis is kept in memory for at most L1_MAX_SECONDS, which
 * bounds how long another instance can serve data after it was invalidated.
 * On the instance that made the change, invalidation is immediate.
 *
 * Only JSON-safe values belong here (no Date objects, no class instances).
 */
const L1_MAX_SECONDS = 15;

class TwoTierCache implements Cache {
  constructor(
    private readonly l1: MemoryCache,
    private readonly l2: Cache | null,
  ) {}

  async get<T>(key: string) {
    const local = await this.l1.get<T>(key);
    if (local !== undefined || !this.l2) return local;
    const shared = await this.l2.get<T>(key);
    if (shared !== undefined) await this.l1.set(key, shared, L1_MAX_SECONDS);
    return shared;
  }
  async set(key: string, value: unknown, ttlSeconds: number) {
    await this.l1.set(key, value, Math.min(ttlSeconds, L1_MAX_SECONDS));
    await this.l2?.set(key, value, ttlSeconds);
  }
  async del(keys: string[]) {
    await this.l1.del(keys);
    await this.l2?.del(keys);
  }
  async track(group: string, key: string, ttlSeconds: number) {
    await (this.l2 ?? this.l1).track(group, key, ttlSeconds);
  }
  async members(group: string) {
    return (this.l2 ?? this.l1).members(group);
  }
}

const g = globalThis as unknown as { __appCache?: Cache };

export function appCache(): Cache {
  if (!g.__appCache) {
    const shared = createCache();
    g.__appCache = new TwoTierCache(new MemoryCache(2_000), shared instanceof MemoryCache ? null : shared);
  }
  return g.__appCache;
}

/** Cache-aside through both layers. */
export function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  return remember(appCache(), key, ttlSeconds, load);
}

/** Drop keys everywhere. Never throws: a cache that can't be reached must not fail a write. */
export async function invalidate(...keys: string[]) {
  try {
    await appCache().del(keys);
  } catch {
    /* entries still expire by TTL */
  }
}

/** Every key the app caches, in one place so writers and readers agree. */
export const CacheKeys = {
  actor: (userId: string) => `actor:${userId}`,
  bell: (userId: string) => `bell:${userId}`,
  menu: (userId: string) => `menu:${userId}`,
  practice: "practice",
  adminNav: "admin:nav",
} as const;
