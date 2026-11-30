import type { DomainEvent } from "@/core/events/domain-event";
import type { BookingKind, SessionMode } from "@/modules/consultants/domain/consultant";
import type { MeetingProvider } from "./meeting-link";

// Payloads hold ISO strings rather than Dates: they round-trip through the
// outbox's JSON column unchanged.

interface Base {
  userId: string;
  consultantId: string;
  /** Optional on older outbox rows written before session modes existed. */
  mode?: SessionMode;
}

export type AppointmentRequested = DomainEvent<
  "appointment.requested",
  Base & {
    mode: SessionMode;
    /** Optional on outbox rows written before booking kinds existed (they were STANDARD). */
    kind?: BookingKind;
    topic: string;
    requestedStart: string;
    /** Every time the client offered; absent on older rows and empty for emergencies. */
    preferredStarts?: string[];
    durationMinutes: number;
  }
>;

export type AppointmentConfirmed = DomainEvent<
  "appointment.confirmed",
  Base & {
    mode: SessionMode;
    scheduledStart: string;
    scheduledEnd: string;
    meetingProvider: MeetingProvider | null;
    meetingUrl: string | null;
  }
>;

export type AppointmentRescheduled = DomainEvent<
  "appointment.rescheduled",
  Base & { mode: SessionMode; previousStart: string; scheduledStart: string; scheduledEnd: string; meetingUrl: string | null }
>;

export type AppointmentDeclined = DomainEvent<"appointment.declined", Base & { reason: string }>;

export type AppointmentCancelled = DomainEvent<
  "appointment.cancelled",
  Base & { cancelledBy: "CLIENT" | "ADMIN"; reason: string | null; wasConfirmed: boolean }
>;

export type AppointmentCompleted = DomainEvent<"appointment.completed", Base>;

export type AppointmentEvent =
  | AppointmentRequested
  | AppointmentConfirmed
  | AppointmentRescheduled
  | AppointmentDeclined
  | AppointmentCancelled
  | AppointmentCompleted;
