import type { Db } from "@/core/db/prisma";

/** Headline numbers for the admin's monitoring panel. */
export class PrismaPlatformStats {
  constructor(private readonly db: Db) {}

  async summary(since: Date) {
    const [clients, newClients, revenue, byMode, messages] = await Promise.all([
      this.db.user.count({ where: { role: "USER" } }),
      this.db.user.count({ where: { role: "USER", createdAt: { gte: since } } }),
      this.db.appointment.aggregate({
        where: { status: { in: ["CONFIRMED", "COMPLETED"] }, scheduledStart: { gte: since } },
        _sum: { priceMinor: true },
      }),
      this.db.appointment.groupBy({
        by: ["mode"],
        where: { createdAt: { gte: since } },
        _count: { _all: true },
      }),
      this.db.chatMessage.count({ where: { createdAt: { gte: since } } }),
    ]);
    const mode = Object.fromEntries(byMode.map((m) => [m.mode, m._count._all])) as Partial<Record<"CHAT" | "CALL", number>>;
    return {
      clients,
      newClients,
      bookedRevenueMinor: revenue._sum.priceMinor ?? 0,
      chatRequests: mode.CHAT ?? 0,
      callRequests: mode.CALL ?? 0,
      messages,
    };
  }
}
