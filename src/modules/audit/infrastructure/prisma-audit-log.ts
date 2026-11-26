import type { Db } from "@/core/db/prisma";
import { logger } from "@/core/logger";
import type { Prisma } from "@/generated/prisma/client";
import type { AuditEntry, AuditFilter, AuditLog } from "../application/ports";

export class PrismaAuditLog implements AuditLog {
  constructor(private readonly db: Db) {}

  async record(entry: AuditEntry) {
    try {
      await this.db.auditLog.create({
        data: {
          actorId: entry.actorId,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId ?? null,
          summary: entry.summary.slice(0, 500),
          metadata: (entry.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        },
      });
    } catch (error) {
      logger.error("audit write failed", { action: entry.action, error });
    }
  }

  async list(filter: AuditFilter) {
    const where: Prisma.AuditLogWhereInput = { actorId: filter.actorId, entityType: filter.entityType };
    const [rows, total] = await Promise.all([
      this.db.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          summary: true,
          createdAt: true,
          actor: { select: { id: true, name: true, role: true } },
        },
      }),
      this.db.auditLog.count({ where }),
    ]);
    return { items: rows, total };
  }
}
