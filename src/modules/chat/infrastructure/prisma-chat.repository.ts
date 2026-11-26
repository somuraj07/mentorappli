import type { Db } from "@/core/db/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { ChatMessageView, ChatRepository, ChatRoomListItem } from "../application/ports";

const messageSelect = {
  id: true,
  body: true,
  createdAt: true,
  sender: { select: { id: true, name: true, role: true } },
} satisfies Prisma.ChatMessageSelect;

export class PrismaChatRepository implements ChatRepository {
  constructor(private readonly db: Db) {}

  async findRoom(appointmentId: string) {
    const row = await this.db.appointment.findUnique({
      where: { id: appointmentId },
      select: {
        id: true,
        userId: true,
        mode: true,
        topic: true,
        status: true,
        durationMinutes: true,
        priceMinor: true,
        scheduledStart: true,
        scheduledEnd: true,
        user: { select: { id: true, name: true } },
        consultant: { select: { id: true, name: true, headline: true, avatarUrl: true } },
      },
    });
    if (!row) return null;
    const { user, ...rest } = row;
    return { ...rest, client: user };
  }

  async listMessages(appointmentId: string, options: { after?: Date; limit?: number } = {}): Promise<ChatMessageView[]> {
    if (options.after) {
      // Inclusive bound: messages written in the same millisecond as the
      // cursor are re-sent and de-duplicated by id on the client.
      return this.db.chatMessage.findMany({
        where: { appointmentId, createdAt: { gte: options.after } },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: options.limit ?? 200,
        select: messageSelect,
      });
    }
    // Latest N, returned oldest-first.
    const rows = await this.db.chatMessage.findMany({
      where: { appointmentId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: options.limit ?? 200,
      select: messageSelect,
    });
    return rows.reverse();
  }

  add(message: { appointmentId: string; senderId: string | null; body: string }) {
    return this.db.chatMessage.create({ data: message, select: messageSelect });
  }

  roomStatus(appointmentId: string) {
    return this.db.appointment.findUnique({
      where: { id: appointmentId },
      select: { status: true, scheduledStart: true, scheduledEnd: true },
    });
  }

  async listRooms(filter: { scope: "active" | "all"; search?: string; take: number; consultantId?: string }): Promise<ChatRoomListItem[]> {
    const q = filter.search?.trim();
    const rows = await this.db.appointment.findMany({
      where: {
        mode: "CHAT",
        consultantId: filter.consultantId,
        status: filter.scope === "active" ? "CONFIRMED" : { in: ["CONFIRMED", "COMPLETED", "CANCELLED"] },
        OR: q
          ? [
              { topic: { contains: q, mode: "insensitive" } },
              { user: { name: { contains: q, mode: "insensitive" } } },
              { consultant: { name: { contains: q, mode: "insensitive" } } },
            ]
          : undefined,
      },
      orderBy: filter.scope === "active" ? { scheduledStart: "asc" } : { updatedAt: "desc" },
      take: filter.take,
      select: {
        id: true,
        topic: true,
        status: true,
        userId: true,
        scheduledStart: true,
        scheduledEnd: true,
        user: { select: { id: true, name: true } },
        consultant: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    // Latest message + count for just these rooms, in one indexed query.
    // (Prisma's relation _count scans all of chat_messages, and a nested
    // take:1 has no per-room LIMIT, so it loads every message.)
    const ids = rows.map((r) => r.id);
    const summaries = ids.length
      ? await this.db.$queryRaw<{ appointment_id: string; body: string | null; created_at: Date | null; sender_id: string | null; n: number }[]>`
          SELECT a.id AS appointment_id, lm.body, lm.created_at, lm.sender_id, COALESCE(mc.n, 0)::int AS n
          FROM appointments a
          LEFT JOIN LATERAL (
            SELECT m.body, m.created_at, m.sender_id FROM chat_messages m
            WHERE m.appointment_id = a.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1
          ) lm ON true
          LEFT JOIN LATERAL (SELECT count(*) AS n FROM chat_messages m WHERE m.appointment_id = a.id) mc ON true
          WHERE a.id = ANY(${ids})`
      : [];
    const byRoom = new Map(summaries.map((r) => [r.appointment_id, r]));

    return rows.map(({ user, userId, ...r }) => {
      const sum = byRoom.get(r.id);
      return {
        ...r,
        client: user,
        messageCount: sum?.n ?? 0,
        lastMessage:
          sum && sum.created_at
            ? { body: sum.body ?? "", createdAt: sum.created_at, fromClient: sum.sender_id === userId, system: sum.sender_id === null }
            : null,
      };
    });
  }

  /** Confirmed chats whose latest message is from the client: the nav badge. One query. */
  async countAwaitingReply(consultantId?: string): Promise<number> {
    const [row] = await this.db.$queryRaw<{ n: number }[]>`
      SELECT count(*)::int AS n
      FROM appointments a
      JOIN LATERAL (
        SELECT m.sender_id FROM chat_messages m
        WHERE m.appointment_id = a.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1
      ) lm ON true
      WHERE a.mode = 'CHAT' AND a.status = 'CONFIRMED' AND lm.sender_id = a.user_id
        AND (${consultantId ?? null}::text IS NULL OR a.consultant_id = ${consultantId ?? null})`;
    return row?.n ?? 0;
  }

  async stats(since: Date) {
    const [messages, rooms] = await Promise.all([
      this.db.chatMessage.count({ where: { createdAt: { gte: since } } }),
      this.db.chatMessage.groupBy({ by: ["appointmentId"], where: { createdAt: { gte: since } } }),
    ]);
    return { messages, activeRooms: rooms.length };
  }
}
