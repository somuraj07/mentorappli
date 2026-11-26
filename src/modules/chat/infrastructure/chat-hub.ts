import type { ChatNotifier } from "../application/ports";

/**
 * In-process pub/sub for chat rooms. When the sender and the reader's stream
 * live in the same server process, delivery is instant. Across instances the
 * stream route also polls the database every couple of seconds, so nothing is
 * missed — swap this for Postgres LISTEN/NOTIFY or Redis to make that instant too.
 *
 * Kept on globalThis so Next.js dev-mode module reloads share one hub.
 */
type Listeners = Map<string, Set<() => void>>;
const g = globalThis as unknown as { __chatHub?: Listeners };

export class InProcessChatHub implements ChatNotifier {
  private readonly rooms: Listeners = (g.__chatHub ??= new Map());

  publish(appointmentId: string) {
    for (const listener of this.rooms.get(appointmentId) ?? []) listener();
  }

  subscribe(appointmentId: string, listener: () => void) {
    let set = this.rooms.get(appointmentId);
    if (!set) this.rooms.set(appointmentId, (set = new Set()));
    set.add(listener);
    return () => {
      set.delete(listener);
      if (set.size === 0) this.rooms.delete(appointmentId);
    };
  }
}
