import "server-only";
import { logger } from "@/core/logger";

/**
 * Read-through cache for hot, shared, non-personal data. Never the source of
 * truth: every failure falls back to the database, and every entry has a TTL
 * as a backstop to explicit invalidation.
 */
export interface Cache {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  del(keys: string[]): Promise<void>;
  /** Remembers a key under a group so the whole group can be dropped at once. */
  track(group: string, key: string, ttlSeconds: number): Promise<void>;
  members(group: string): Promise<string[]>;
}

/** Cache-aside helper: return the cached value, or load, store and return it. */
export async function remember<T>(cache: Cache, key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  try {
    const hit = await cache.get<T>(key);
    if (hit !== undefined) return hit;
  } catch (error) {
    logger.warn("cache read failed; using database", { key, error });
  }
  const value = await load();
  cache.set(key, value, ttlSeconds).catch((error) => logger.warn("cache write failed", { key, error }));
  return value;
}

/** Upstash Redis over its REST API (works from serverless; no TCP pool). */
export class UpstashRestCache implements Cache {
  /** Used while Redis is unreachable; requests skip Redis until #downUntil, then try it again. */
  #memory: MemoryCache | null = null;
  #downUntil = 0;
  #failures = 0;

  constructor(
    private readonly url: string,
    private readonly token: string,
  ) {}

  /**
   * A single slow or failed call just falls back for that call (a cold TLS
   * connect to Upstash occasionally takes >1s). Three in a row means Redis is
   * really unreachable: skip it for a minute, then try again.
   */
  private giveUp(error: unknown): MemoryCache {
    this.#memory ??= new MemoryCache();
    this.#failures += 1;
    if (this.#failures >= 3 && !this.down) {
      const message = error instanceof Error ? error.message : String(error);
      logger.warn("Redis is not usable; using the in-memory cache for a minute", { message });
      this.#downUntil = Date.now() + 60_000;
      this.#failures = 0;
    }
    return this.#memory;
  }

  private get down() {
    return this.#memory !== null && Date.now() < this.#downUntil;
  }

  private async pipeline(commands: (string | number)[][]): Promise<unknown[]> {
    const res = await fetch(`${this.url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(1_000), // a slow cache must never slow the page
    });
    if (!res.ok) throw new Error(`Upstash ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const failed = out.find((r) => r.error);
    if (failed) throw new Error(`Upstash: ${failed.error}`);
    this.#failures = 0;
    return out.map((r) => r.result);
  }

  async get<T>(key: string) {
    if (this.down) return this.#memory!.get<T>(key);
    try {
      const [raw] = await this.pipeline([["GET", key]]);
      return typeof raw === "string" ? (JSON.parse(raw) as T) : undefined;
    } catch (error) {
      return this.giveUp(error).get<T>(key);
    }
  }
  async set(key: string, value: unknown, ttlSeconds: number) {
    if (this.down) return this.#memory!.set(key, value, ttlSeconds);
    try {
      await this.pipeline([["SET", key, JSON.stringify(value), "EX", ttlSeconds]]);
    } catch (error) {
      await this.giveUp(error).set(key, value, ttlSeconds);
    }
  }
  async del(keys: string[]) {
    if (!keys.length) return;
    if (this.down) return this.#memory!.del(keys);
    try {
      await this.pipeline([["DEL", ...keys]]);
    } catch (error) {
      await this.giveUp(error).del(keys);
    }
  }
  async track(group: string, key: string, ttlSeconds: number) {
    if (this.down) return this.#memory!.track(group, key, ttlSeconds);
    try {
      await this.pipeline([["SADD", group, key], ["EXPIRE", group, ttlSeconds * 4]]);
    } catch (error) {
      await this.giveUp(error).track(group, key, ttlSeconds);
    }
  }
  async members(group: string) {
    if (this.down) return this.#memory!.members(group);
    try {
      const [raw] = await this.pipeline([["SMEMBERS", group]]);
      return Array.isArray(raw) ? (raw as string[]) : [];
    } catch (error) {
      return this.giveUp(error).members(group);
    }
  }
}

/**
 * Per-instance fallback when Redis isn't configured. Correct on one server;
 * with several instances, another instance may serve data up to its TTL old.
 */
export class MemoryCache implements Cache {
  readonly #entries = new Map<string, { value: string; expires: number }>();
  readonly #groups = new Map<string, Set<string>>();
  constructor(private readonly maxEntries = 500) {}

  async get<T>(key: string) {
    const e = this.#entries.get(key);
    if (!e) return undefined;
    if (e.expires < Date.now()) {
      this.#entries.delete(key);
      return undefined;
    }
    return JSON.parse(e.value) as T;
  }
  async set(key: string, value: unknown, ttlSeconds: number) {
    if (this.#entries.size >= this.maxEntries) this.#entries.delete(this.#entries.keys().next().value!);
    this.#entries.set(key, { value: JSON.stringify(value), expires: Date.now() + ttlSeconds * 1000 });
  }
  async del(keys: string[]) {
    for (const k of keys) this.#entries.delete(k);
  }
  async track(group: string, key: string, _ttlSeconds: number) {
    const set = this.#groups.get(group) ?? new Set<string>();
    set.add(key);
    this.#groups.set(group, set);
  }
  async members(group: string) {
    return [...(this.#groups.get(group) ?? [])];
  }
}

/** Redis when configured (Vercel Marketplace Upstash sets KV_REST_API_*), memory otherwise. */
export function createCache(): Cache {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new UpstashRestCache(url, token);
  return new MemoryCache();
}
