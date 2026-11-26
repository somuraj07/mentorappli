import type { Db } from "@/core/db/prisma";
import type { Directory, NewNotification, NotificationRepository } from "../application/ports";

export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly db: Db) {}

  async createMany(items: NewNotification[]) {
    if (items.length) await this.db.notification.createMany({ data: items });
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
  }
}

export class PrismaDirectory implements Directory {
  constructor(private readonly db: Db) {}

  user(id: string) {
    return this.db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, timezone: true } });
  }

  async consultantName(id: string) {
    return (await this.db.consultant.findUnique({ where: { id }, select: { name: true } }))?.name ?? null;
  }

  async mentorRecipient(consultantId: string) {
    const row = await this.db.consultant.findUnique({
      where: { id: consultantId },
      select: { user: { select: { id: true, email: true, isActive: true } } },
    });
    return row?.user?.isActive ? { id: row.user.id, email: row.user.email } : null;
  }

  superAdminRecipients() {
    return this.db.user.findMany({ where: { role: "SUPER_ADMIN", isActive: true }, select: { id: true, email: true } });
  }

  adminRecipients() {
    return this.db.user.findMany({
      where: { role: { in: ["ADMIN", "SUPER_ADMIN"] }, isActive: true },
      select: { id: true, email: true },
    });
  }
}
