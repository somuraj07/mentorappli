import type { AvailabilityWindow } from "./weekly-schedule";

/** How a session takes place. Mirrors the Prisma enum. */
export const SessionMode = { CHAT: "CHAT", CALL: "CALL" } as const;
export type SessionMode = (typeof SessionMode)[keyof typeof SessionMode];
export const isSessionMode = (v: unknown): v is SessionMode => v === "CHAT" || v === "CALL";

export const SESSION_MODE_LABEL: Record<SessionMode, string> = { CHAT: "Chat", CALL: "Call" };

/** Standard: client offers times, admin confirms one. Emergency: talk now, at a higher rate. */
export const BookingKind = { STANDARD: "STANDARD", EMERGENCY: "EMERGENCY" } as const;
export type BookingKind = (typeof BookingKind)[keyof typeof BookingKind];
export const BOOKING_KIND_LABEL: Record<BookingKind, string> = { STANDARD: "Standard", EMERGENCY: "Emergency" };

/**
 * The practice: what the one admin (who is also the only mentor) offers.
 * There is exactly one. Clients see its prices and hours, never a profile.
 */
export interface Practice {
  id: string;
  /** Paise per minute. */
  chatRate: number;
  /** Paise per minute. */
  callRate: number;
  /** Paise per minute, for emergency (talk now) sessions. */
  emergencyChatRate: number;
  /** Paise per minute, for emergency (talk now) sessions. */
  emergencyCallRate: number;
  timezone: string;
  /** Whether clients can book right now. */
  isActive: boolean;
}

export interface PracticeWithSchedule extends Practice {
  availability: AvailabilityWindow[];
}

/** What a client can pick as the topic of a session. */
export const MENTORSHIP_CATEGORIES = [
  "Startup",
  "Political strategy",
  "Business strategies",
  "Office politics",
  "Emotional support",
  "Society related problems",
  "Moral support",
  "Workplace politics",
  "Departmental politics",
  "Family side problems",
  "Protection from enemies",
  "Avoid unnecessary disturbance",
  "Avoid dangers & risky situations",
  "Avoid depression circumstances",
  "Something else",
] as const;

/** The topics shown as cards on the home page and dashboard ("Something else" stays in the booking form only). */
export const TOPIC_CARDS = MENTORSHIP_CATEGORIES.filter((t) => t !== "Something else");

export type MentorshipCategory = (typeof MENTORSHIP_CATEGORIES)[number];

export const isMentorshipCategory = (v: unknown): v is MentorshipCategory =>
  (MENTORSHIP_CATEGORIES as readonly unknown[]).includes(v);

export const rateFor = (
  c: Pick<Practice, "chatRate" | "callRate"> & Partial<Pick<Practice, "emergencyChatRate" | "emergencyCallRate">>,
  mode: SessionMode,
  kind: BookingKind = BookingKind.STANDARD,
) =>
  kind === BookingKind.EMERGENCY
    ? (mode === SessionMode.CHAT ? c.emergencyChatRate : c.emergencyCallRate) ?? 0
    : mode === SessionMode.CHAT
      ? c.chatRate
      : c.callRate;

/** Session price: per-minute rate × length, in paise. */
export function priceFor(ratePerMinute: number, durationMinutes: number): number {
  return ratePerMinute * durationMinutes;
}
