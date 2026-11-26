import type { EventBus } from "@/core/events/event-bus";
import type {
  AppointmentCancelled,
  AppointmentCompleted,
  AppointmentConfirmed,
  AppointmentRescheduled,
} from "@/modules/appointments/domain/appointment.events";
import type { PostSystemMessage } from "./send-message";

/**
 * `{{t:ISO}}` marks an instant inside a system message. The chat UI renders it
 * in each viewer's own timezone.
 */
export const timeToken = (iso: string) => `{{t:${iso}}}`;

/** Writes lifecycle lines into chat rooms so both sides see what changed. */
export function registerChatSubscribers(bus: EventBus, system: PostSystemMessage) {
  bus.subscribe<AppointmentConfirmed>("appointment.confirmed", async function openChatRoom(e) {
    if (e.payload.mode !== "CHAT") return;
    await system.execute(e.aggregateId, `Session confirmed for ${timeToken(e.payload.scheduledStart)}. The chat opens 15 minutes before the start time.`);
  });

  bus.subscribe<AppointmentRescheduled>("appointment.rescheduled", async function noteReschedule(e) {
    if (e.payload.mode !== "CHAT") return;
    await system.execute(e.aggregateId, `Session moved to ${timeToken(e.payload.scheduledStart)}.`);
  });

  bus.subscribe<AppointmentCompleted>("appointment.completed", async function closeRoom(e) {
    if (e.payload.mode !== "CHAT") return;
    await system.execute(e.aggregateId, "Session marked complete. This chat is now read-only.");
  });

  bus.subscribe<AppointmentCancelled>("appointment.cancelled", async function closeRoomOnCancel(e) {
    if (!e.payload.wasConfirmed || e.payload.mode !== "CHAT") return;
    await system.execute(e.aggregateId, "Session cancelled. This chat is now closed.");
  });
}
