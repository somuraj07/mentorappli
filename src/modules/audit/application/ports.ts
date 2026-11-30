/**
 * The audit trail answers "who did what, when". Every admin mutation (and
 * a client deleting their account) records one entry after its use case succeeds. A failed
 * audit write never fails the action (it is logged instead).
 */
/** "consultant" remains for entries written before there was a single practice. */
export type AuditEntityType = "appointment" | "practice" | "consultant" | "user" | "chat" | "payment";

export interface AuditEntry {
  actorId: string | null;
  action: string;
  entityType: AuditEntityType;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: Date;
  actor: { id: string; name: string; role: string } | null;
}

export interface AuditFilter {
  actorId?: string;
  entityType?: AuditEntityType;
  page: number;
  pageSize: number;
}

export interface AuditLog {
  record(entry: AuditEntry): Promise<void>;
  list(filter: AuditFilter): Promise<{ items: AuditLogItem[]; total: number }>;
}
