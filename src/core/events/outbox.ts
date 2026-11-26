import "server-only";
import type { Db, Tx } from "@/core/db/prisma";
import { logger } from "@/core/logger";
import type { DomainEvent } from "./domain-event";
import type { EventBus } from "./event-bus";

/** Writes events inside the caller's transaction. */
export async function appendToOutbox(tx: Tx, events: readonly DomainEvent[]) {
  if (events.length === 0) return;
  await tx.outboxEvent.createMany({
    data: events.map((e) => ({
      id: e.id,
      name: e.name,
      aggregateId: e.aggregateId,
      payload: e.payload as object,
      occurredAt: e.occurredAt,
    })),
  });
}

/**
 * Publishes committed events to in-process subscribers, then marks them
 * dispatched. If the process dies in between, rows stay undispatched and
 * `replayPending` picks them up (wire it to a cron route or worker).
 */
export class OutboxDispatcher {
  constructor(
    private readonly db: Db,
    private readonly bus: EventBus,
  ) {}

  async dispatch(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) return;
    await this.bus.publish(events);
    await this.markDispatched(events.map((e) => e.id));
  }

  /**
   * Only replays events older than `graceMs`, so a request that is mid-dispatch
   * right now isn't double-delivered by a concurrent replay.
   */
  async replayPending(limit = 100, graceMs = 120_000): Promise<number> {
    const rows = await this.db.outboxEvent.findMany({
      where: { dispatchedAt: null, occurredAt: { lt: new Date(Date.now() - graceMs) } },
      orderBy: { occurredAt: "asc" },
      take: limit,
    });

    const events: DomainEvent[] = rows.map((r) => ({
      id: r.id,
      name: r.name,
      aggregateId: r.aggregateId,
      occurredAt: r.occurredAt,
      payload: r.payload,
    }));

    await this.dispatch(events);
    if (events.length) logger.info("outbox replayed", { count: events.length });
    return events.length;
  }

  private async markDispatched(ids: string[]) {
    try {
      await this.db.outboxEvent.updateMany({ where: { id: { in: ids } }, data: { dispatchedAt: new Date() } });
    } catch (error) {
      // Not fatal: worst case the events are replayed, and handlers are idempotent-safe.
      logger.warn("failed to mark outbox events dispatched", { ids, error });
    }
  }
}
