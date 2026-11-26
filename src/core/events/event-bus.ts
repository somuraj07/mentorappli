import type { DomainEvent } from "./domain-event";
import { logger } from "@/core/logger";

type Handler<E extends DomainEvent> = (event: E) => Promise<void> | void;

/**
 * In-process pub/sub for domain events.
 *
 * Handlers are side effects (notifications, emails, projections). They must
 * never be able to fail the command that produced the event: the state change
 * is already committed, and the event is durable in the outbox. So each
 * handler runs in isolation and failures are logged, not thrown.
 *
 * The interface is deliberately small so it can be swapped for a queue-backed
 * implementation (e.g. a worker draining the outbox) without touching callers.
 */
export interface EventBus {
  subscribe<E extends DomainEvent>(name: E["name"], handler: Handler<E>): void;
  publish(events: readonly DomainEvent[]): Promise<void>;
}

export class InProcessEventBus implements EventBus {
  readonly #handlers = new Map<string, Handler<DomainEvent>[]>();

  subscribe<E extends DomainEvent>(name: E["name"], handler: Handler<E>): void {
    const list = this.#handlers.get(name) ?? [];
    list.push(handler as Handler<DomainEvent>);
    this.#handlers.set(name, list);
  }

  async publish(events: readonly DomainEvent[]): Promise<void> {
    for (const event of events) {
      const handlers = this.#handlers.get(event.name) ?? [];
      const results = await Promise.allSettled(handlers.map((handle) => handle(event)));

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          logger.error("event handler failed", {
            event: event.name,
            eventId: event.id,
            handler: handlers[index]?.name || `#${index}`,
            error: result.reason,
          });
        }
      });
    }
  }
}
