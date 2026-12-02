import { CacheKeys, invalidate } from "@/core/cache/app-cache";
import type { Db } from "@/core/db/prisma";
import type { Directory, NewNotification, NotificationRepository } from "../application/ports";

export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly db: Db) {}

  async createMany(items: NewNotification[]) {
    if (!items.length) return;
    await this.db.notification.createMany({ data: items });
    await invalidate(...new Set(items.map((n) => CacheKeys.bell(n.userId))));
  }

  listForUser(userId: string, limit = 30) {
    return this.db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
    });
  }

  unreadCount(userId: string) {
    return this.db.notification.count({ where: { userId, readAt: null } });
  }

  async markRead(userId: string, ids?: string[]) {
    await this.db.notification.updateMany({
      where: { userId, readAt: null, id: ids ? { in: ids } : undefined },
      data: { readAt: new Date() },
    });
    await invalidate(CacheKeys.bell(userId));
  }
}

export class PrismaDirectory implements Directory {
  constructor(private readonly db: Db) {}

  user(id: string) {
    return this.db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, timezone: true } });
  }

  adminRecipients() {
    return this.db.user.findMany({ where: { role: "ADMIN", isActive: true }, select: { id: true, email: true } });
  }
}
