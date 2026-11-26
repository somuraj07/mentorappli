import type { Db } from "@/core/db/prisma";
import { isUniqueViolation } from "@/core/db/errors";
import { ConflictError } from "@/core/errors/app-error";
import type { Role } from "../domain/role";
import type { User } from "../domain/user";
import type { NewUser, UserRepository } from "../application/ports";
import type { AccountDeletionStore } from "../application/delete-account";
import type { MentorAccountStore } from "../application/manage-staff";

const publicFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  timezone: true,
  isActive: true,
  createdAt: true,
} as const;

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: Db) {}

  findById(id: string): Promise<User | null> {
    return this.db.user.findUnique({ where: { id }, select: publicFields });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.db.user.findUnique({ where: { email }, select: publicFields });
  }

  findByEmailWithCredentials(email: string) {
    return this.db.user.findUnique({ where: { email }, select: { ...publicFields, passwordHash: true } });
  }

  async existsByEmail(email: string) {
    return (await this.db.user.count({ where: { email } })) > 0;
  }

  async create(user: NewUser): Promise<User> {
    const { acceptedTermsVersion, ...data } = user;
    try {
      return await this.db.user.create({
        data: { ...data, ...(acceptedTermsVersion ? { termsVersion: acceptedTermsVersion, termsAcceptedAt: new Date() } : {}) },
        select: publicFields,
      });
    } catch (error) {
      // Lost a race with a concurrent sign-up for the same email.
      if (isUniqueViolation(error, "email")) throw new ConflictError("An account with this email already exists.");
      throw error;
    }
  }

  async updateRole(id: string, role: Role) {
    await this.db.user.update({ where: { id }, data: { role } });
  }

  countByRole(role: Role, options: { activeOnly?: boolean } = {}) {
    return this.db.user.count({ where: { role, isActive: options.activeOnly ? true : undefined } });
  }

  async setActive(id: string, isActive: boolean) {
    await this.db.user.update({ where: { id }, data: { isActive } });
  }

  async updatePassword(id: string, passwordHash: string) {
    await this.db.user.update({ where: { id }, data: { passwordHash } });
  }

  listIdsByRole(role: Role) {
    return this.db.user.findMany({ where: { role }, select: { id: true, email: true } });
  }
}

export interface UserListItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  isActive: boolean;
  createdAt: Date;
  sessions: number;
}

/** Read model for the admin "Clients" table. */
export class PrismaUserQueries {
  constructor(private readonly db: Db) {}

  async list(filter: { search?: string; role?: Role | Role[]; page: number; pageSize: number }) {
    const q = filter.search?.trim();
    const where = {
      role: Array.isArray(filter.role) ? { in: filter.role } : filter.role,
      OR: q
        ? [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ]
        : undefined,
    };

    const [rows, total] = await Promise.all([
      this.db.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
        select: publicFields,
      }),
      this.db.user.count({ where }),
    ]);

    // Scoped to this page's users (relation _count would aggregate the whole table).
    const sessions = rows.length
      ? await this.db.appointment.groupBy({ by: ["userId"], where: { userId: { in: rows.map((r) => r.id) } }, _count: { _all: true } })
      : [];
    const sessionsBy = new Map(sessions.map((g) => [g.userId, g._count._all]));
    const items: UserListItem[] = rows.map(({ timezone: _tz, ...u }) => ({ ...u, sessions: sessionsBy.get(u.id) ?? 0 }));
    return { items, total };
  }
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  createdBy: string | null;
  confirmed: number;
  messages: number;
  lastActiveAt: Date | null;
}

/** Read model for the super admin "Team" page: who works here and how much. */
export class PrismaStaffQueries {
  constructor(private readonly db: Db) {}

  async list(): Promise<StaffMember[]> {
    const staff = await this.db.user.findMany({
      where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
      orderBy: [{ role: "desc" }, { createdAt: "asc" }],
      select: { ...publicFields, createdById: true },
    });
    const ids = staff.map((s) => s.id);
    const creatorIds = [...new Set(staff.map((s) => s.createdById).filter((v): v is string => !!v))];

    const [confirmed, lastSeen, creators, messageCounts] = await Promise.all([
      this.db.auditLog.groupBy({
        by: ["actorId"],
        where: { actorId: { in: ids }, action: "appointment.confirmed" },
        _count: { _all: true },
      }),
      this.db.auditLog.groupBy({ by: ["actorId"], where: { actorId: { in: ids } }, _max: { createdAt: true } }),
      this.db.user.findMany({ where: { id: { in: creatorIds } }, select: { id: true, name: true } }),
      this.db.chatMessage.groupBy({ by: ["senderId"], where: { senderId: { in: ids } }, _count: { _all: true } }),
    ]);
    const messagesBy = new Map(messageCounts.map((m) => [m.senderId, m._count._all]));

    const confirmedBy = new Map(confirmed.map((c) => [c.actorId, c._count._all]));
    const lastBy = new Map(lastSeen.map((c) => [c.actorId, c._max.createdAt]));
    const creatorName = new Map(creators.map((c) => [c.id, c.name]));

    return staff.map(({ createdById, timezone: _tz, ...s }) => ({
      ...s,
      createdBy: createdById ? (creatorName.get(createdById) ?? null) : null,
      confirmed: confirmedBy.get(s.id) ?? 0,
      messages: messagesBy.get(s.id) ?? 0,
      lastActiveAt: lastBy.get(s.id) ?? null,
    }));
  }
}

/** Creates mentor logins and links them to their profile in one transaction. */
export class PrismaMentorAccounts implements MentorAccountStore {
  constructor(private readonly db: Db) {}

  findProfile(consultantId: string) {
    return this.db.consultant.findUnique({
      where: { id: consultantId },
      select: { id: true, name: true, timezone: true, userId: true },
    });
  }

  async createLinkedMentor(consultantId: string, user: NewUser): Promise<User> {
    try {
      return await this.db.$transaction(async (tx) => {
        const { acceptedTermsVersion: _staffAccounts, ...data } = user;
        const created = await tx.user.create({ data, select: publicFields });
        // Only links a profile that still has no login: loses cleanly to a concurrent issue.
        const { count } = await tx.consultant.updateMany({
          where: { id: consultantId, userId: null },
          data: { userId: created.id, isActive: false },
        });
        if (count === 0) throw new ConflictError("This mentor already has a login.");
        return created;
      });
    } catch (error) {
      if (isUniqueViolation(error, "email")) throw new ConflictError("An account with this email already exists.");
      throw error;
    }
  }
}

/** Right-to-erasure storage. See DeleteOwnAccount for the rules. */
export class PrismaAccountDeletion implements AccountDeletionStore {
  constructor(private readonly db: Db) {}

  async blockers(userId: string) {
    const [openSessions, pendingPayments, refundsDue] = await Promise.all([
      this.db.appointment.count({ where: { userId, status: { in: ["PENDING", "CONFIRMED"] } } }),
      this.db.payment.count({ where: { userId, status: "PENDING", expiresAt: { gt: new Date() } } }),
      this.db.payment.count({ where: { userId, refundStatus: "REQUIRED" } }),
    ]);
    return { openSessions, pendingPayments, refundsDue };
  }

  async anonymise(userId: string, at: Date) {
    await this.db.$transaction([
      this.db.notification.deleteMany({ where: { userId } }),
      this.db.user.update({
        where: { id: userId },
        data: {
          name: "Deleted user",
          email: `deleted-${userId}@deleted.invalid`,
          phone: null,
          passwordHash: null,
          isActive: false,
          deletedAt: at,
        },
      }),
    ]);
  }
}
