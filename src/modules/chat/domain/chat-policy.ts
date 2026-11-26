import { addMinutes } from "@/core/time/zoned";

/**
 * When a chat room accepts messages.
 *
 *   PENDING                 → "awaiting"   nobody can post yet
 *   CONFIRMED, before open  → "scheduled"  staff can post (e.g. "see you at 6"), client reads
 *   CONFIRMED, in window    → "open"       both sides post
 *   CONFIRMED, after window → "ended"      read-only until staff marks it complete
 *   COMPLETED / CANCELLED / DECLINED → "closed"  read-only for good
 *
 * The window runs from `opensBeforeMinutes` before the scheduled start until
 * `closesAfterMinutes` after the scheduled end.
 */
export const ChatPolicy = {
  opensBeforeMinutes: 15,
  closesAfterMinutes: 30,
  maxMessageLength: 2000,
} as const;

export type RoomState = "awaiting" | "scheduled" | "open" | "ended" | "closed";

export interface RoomTiming {
  status: "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED";
  scheduledStart: Date | null;
  scheduledEnd: Date | null;
}

export function roomState(room: RoomTiming, now: Date): RoomState {
  if (room.status === "PENDING") return "awaiting";
  if (room.status !== "CONFIRMED" || !room.scheduledStart || !room.scheduledEnd) return "closed";
  if (now < addMinutes(room.scheduledStart, -ChatPolicy.opensBeforeMinutes)) return "scheduled";
  if (now > addMinutes(room.scheduledEnd, ChatPolicy.closesAfterMinutes)) return "ended";
  return "open";
}

export function canPost(state: RoomState, side: "client" | "staff"): boolean {
  if (state === "open") return true;
  // Staff can leave a note before the session or wrap up after it.
  return side === "staff" && (state === "scheduled" || state === "ended");
}

export const opensAt = (start: Date) => addMinutes(start, -ChatPolicy.opensBeforeMinutes);
export const closesAt = (end: Date) => addMinutes(end, ChatPolicy.closesAfterMinutes);
