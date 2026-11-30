import type { DomainEvent } from "@/core/events/domain-event";
import type { Interval } from "@/core/time/zoned";
import type { BookingKind, PracticeWithSchedule, SessionMode } from "@/modules/consultants/domain/consultant";
import type { Appointment, AppointmentStatus } from "../domain/appointment";
import type { MeetingProvider } from "../domain/meeting-link";

// ── Write side ─────────────────────────────────────────────────────────────

export interface ScheduledConflict {
  id: string;
  topic: string;
  clientName: string;
  start: Date;
  end: Date;
}

export interface AppointmentRepository {
  findById(id: string): Promise<Appointment | null>;
  /**
   * Persists the aggregate and its pending events atomically (transactional
   * outbox). Returns the events so the caller can dispatch them.
   * Throws ConcurrencyError on a stale version, ConflictError on double-booking.
   */
  save(appointment: Appointment): Promise<DomainEvent[]>;
  findConfirmedOverlapping(consultantId: string, interval: Interval, excludeId?: string): Promise<ScheduledConflict[]>;
  countOpenForUser(userId: string): Promise<number>;
  existsForPayment(paymentId: string): Promise<boolean>;
  existsOpenRequest(userId: string, consultantId: string, start: Date): Promise<boolean>;
}

export interface EventDispatcher {
  dispatch(events: DomainEvent[]): Promise<void>;
}

/** The slice of the practice module this module depends on. */
export interface ConsultantLookup {
  findById(id: string): Promise<PracticeWithSchedule | null>;
}

export interface Clock {
  now(): Date;
}

// ── Read side ──────────────────────────────────────────────────────────────

/** The practice an appointment belongs to (there is only one). */
export interface ConsultantSummary {
  id: string;
  timezone: string;
}

export interface AppointmentListItem {
  id: string;
  mode: SessionMode;
  kind: BookingKind;
  topic: string;
  status: AppointmentStatus;
  durationMinutes: number;
  priceMinor: number;
  requestedStart: Date;
  /** Times the client offered (standard), earliest first. */
  preferredStarts: Date[];
  scheduledStart: Date | null;
  scheduledEnd: Date | null;
  meetingProvider: MeetingProvider | null;
  meetingUrl: string | null;
  createdAt: Date;
  consultant: ConsultantSummary;
}

export interface AppointmentDetail extends AppointmentListItem {
  details: string | null;
  adminNote: string | null;
  closingReason: string | null;
  version: number;
  updatedAt: Date;
  client: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    timezone: string;
    /** Profile the client chose to share; any of it may be missing. */
    dateOfBirth: Date | null;
    gender: string | null;
    religion: string | null;
    profession: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
  };
  payment: {
    id: string;
    status: "PENDING" | "PAID" | "UNDERPAID" | "EXPIRED" | "FAILED";
    amountMinor: number;
    paidAmountMinor: number | null;
    utr: string | null;
    paidAt: Date | null;
    refundStatus: "NONE" | "REQUIRED" | "REFUNDED";
  } | null;
}

export interface AdminListItem extends AppointmentListItem {
  client: { id: string; name: string; email: string };
}

export type ClientScope = "upcoming" | "pending" | "past";

export interface AdminListFilter {
  status?: AppointmentStatus;
  consultantId?: string;
  search?: string;
  page: number;
  pageSize: number;
}

export interface AdminOverview {
  pendingCount: number;
  oldestPendingAt: Date | null;
  todaySessions: AdminListItem[];
  confirmedNext7Days: number;
  completedLast30Days: number;
  revenueLast30DaysMinor: number;
  recentRequests: AdminListItem[];
}

export interface TimelineEntry {
  id: string;
  name: string;
  occurredAt: Date;
  payload: Record<string, unknown>;
}

export interface AppointmentQueries {
  listForClient(userId: string, scope: ClientScope): Promise<AppointmentListItem[]>;
  countsForClient(userId: string): Promise<Record<ClientScope, number>>;
  getForClient(userId: string, id: string): Promise<AppointmentDetail | null>;
  getForAdmin(id: string): Promise<AppointmentDetail | null>;
  listForAdmin(filter: AdminListFilter): Promise<{ items: AdminListItem[]; total: number }>;
  countByStatus(consultantId?: string): Promise<Record<AppointmentStatus, number>>;
  adminOverview(range: { dayStart: Date; dayEnd: Date }): Promise<AdminOverview>;
  consultantSessionsBetween(consultantId: string, range: Interval): Promise<ScheduledConflict[]>;
  /** Lifecycle history, read from the outbox — the event log doubles as an audit trail. */
  timeline(appointmentId: string): Promise<TimelineEntry[]>;
}
