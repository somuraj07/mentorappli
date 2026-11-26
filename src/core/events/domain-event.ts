/**
 * A fact that already happened inside the domain. Named in the past tense,
 * immutable, and serialisable so it can sit in the outbox table.
 */
export interface DomainEvent<TName extends string = string, TPayload = unknown> {
  readonly id: string;
  readonly name: TName;
  readonly aggregateId: string;
  readonly occurredAt: Date;
  readonly payload: TPayload;
}

export function createEvent<TName extends string, TPayload>(
  name: TName,
  aggregateId: string,
  payload: TPayload,
): DomainEvent<TName, TPayload> {
  return Object.freeze({
    id: crypto.randomUUID(),
    name,
    aggregateId,
    occurredAt: new Date(),
    payload,
  });
}

/** Mixin-free base for aggregates that record events as they change. */
export abstract class AggregateRoot<TEvent extends DomainEvent = DomainEvent> {
  #pending: TEvent[] = [];

  protected record(event: TEvent): void {
    this.#pending.push(event);
  }

  /** Hands over recorded events exactly once. */
  pullEvents(): TEvent[] {
    const events = this.#pending;
    this.#pending = [];
    return events;
  }
}
