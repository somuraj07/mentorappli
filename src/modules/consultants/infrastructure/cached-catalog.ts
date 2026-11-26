import type { Cache } from "@/core/cache/cache";
import { remember } from "@/core/cache/cache";
import { logger } from "@/core/logger";
import type { ConsultantDraft, ConsultantQueries, ConsultantRepository } from "../application/ports";
import type { AvailabilityWindow } from "../domain/weekly-schedule";

/*
 * The public mentor catalogue is the hottest read in the app (home page,
 * client dashboard, mentors page, every profile page) and changes rarely.
 * These decorators cache exactly that and invalidate on every write.
 *
 * Deliberately NOT cached: findById (booking and pricing read it and must be
 * exact) and the admin list.
 */

const TTL = 120;
const ACTIVE = "catalog:active";
const SLUGS = "catalog:slugs";
const slugKey = (slug: string) => `catalog:slug:${slug}`;

export class CatalogCache {
  constructor(private readonly cache: Cache) {}

  activeList<T>(load: () => Promise<T>) {
    return remember(this.cache, ACTIVE, TTL, load);
  }

  async bySlug<T>(slug: string, load: () => Promise<T>) {
    const key = slugKey(slug);
    const value = await remember(this.cache, key, TTL, load);
    this.cache.track(SLUGS, key, TTL).catch(() => undefined);
    return value;
  }

  /** Drops the listing and every cached profile. Writes are rare, so dropping all is simplest. */
  async invalidateAll() {
    try {
      await this.cache.del([ACTIVE, SLUGS, ...(await this.cache.members(SLUGS))]);
    } catch (error) {
      logger.warn("catalog cache invalidation failed; entries expire within TTL", { error });
    }
  }
}

export class CachedConsultantRepository implements ConsultantRepository {
  constructor(
    private readonly inner: ConsultantRepository,
    private readonly catalog: CatalogCache,
  ) {}

  findById(id: string) {
    return this.inner.findById(id);
  }
  findBySlug(slug: string) {
    return this.catalog.bySlug(slug, () => this.inner.findBySlug(slug));
  }
  slugExists(slug: string, exceptId?: string) {
    return this.inner.slugExists(slug, exceptId);
  }
  findIdByUserId(userId: string) {
    return this.inner.findIdByUserId(userId);
  }

  private async write<T>(op: Promise<T>): Promise<T> {
    const result = await op;
    await this.catalog.invalidateAll();
    return result;
  }
  create(draft: ConsultantDraft & { slug: string }) {
    return this.write(this.inner.create(draft));
  }
  update(id: string, draft: Partial<ConsultantDraft>) {
    return this.write(this.inner.update(id, draft));
  }
  replaceAvailability(id: string, windows: AvailabilityWindow[]) {
    return this.write(this.inner.replaceAvailability(id, windows));
  }
  hideByUserId(userId: string) {
    return this.write(this.inner.hideByUserId(userId));
  }
}

export class CachedConsultantQueries implements ConsultantQueries {
  constructor(
    private readonly inner: ConsultantQueries,
    private readonly catalog: CatalogCache,
  ) {}

  listActive() {
    return this.catalog.activeList(() => this.inner.listActive());
  }
  listAll() {
    return this.inner.listAll();
  }
}
