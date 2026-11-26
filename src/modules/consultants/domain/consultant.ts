import type { AvailabilityWindow } from "./weekly-schedule";

/** How a session takes place. Mirrors the Prisma enum. */
export const SessionMode = { CHAT: "CHAT", CALL: "CALL" } as const;
export type SessionMode = (typeof SessionMode)[keyof typeof SessionMode];
export const isSessionMode = (v: unknown): v is SessionMode => v === "CHAT" || v === "CALL";

export const SESSION_MODE_LABEL: Record<SessionMode, string> = { CHAT: "Chat", CALL: "Call" };

export interface Consultant {
  id: string;
  slug: string;
  name: string;
  headline: string;
  bio: string;
  expertise: string[];
  languages: string[];
  yearsExperience: number;
  /** Paise per minute. */
  chatRate: number;
  /** Paise per minute. */
  callRate: number;
  timezone: string;
  avatarUrl: string | null;
  /** Listed to clients. */
  isActive: boolean;
  /** The MENTOR login running this profile, if one was issued. */
  userId: string | null;
}

export interface ConsultantWithSchedule extends Consultant {
  availability: AvailabilityWindow[];
}

/** The areas mentors are listed under. Mentors may add their own tags too. */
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
] as const;

export const rateFor = (c: Pick<Consultant, "chatRate" | "callRate">, mode: SessionMode) =>
  mode === SessionMode.CHAT ? c.chatRate : c.callRate;

/** Session price: per-minute rate × length, in paise. */
export function priceFor(ratePerMinute: number, durationMinutes: number): number {
  return ratePerMinute * durationMinutes;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
