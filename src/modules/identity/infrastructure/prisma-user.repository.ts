import type { Db } from "@/core/db/prisma";
import { isUniqueViolation } from "@/core/db/errors";
import { ConflictError } from "@/core/errors/app-error";
import type { Role } from "../domain/role";
import type { ClientProfile } from "../domain/profile";
import type { User } from "../domain/user";
import type { NewUser, UserRepository } from "../application/ports";
import type { AccountDeletionStore } from "../application/delete-account";
import { forgetUser } from "./actor-cache";

const publicFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  timezone: true,
  isActive: true,
  createdAt: true,
  avatarUrl: true,
  dateOfBirth: true,
  gender: true,
  religion: true,
  profession: true,
  addressLine: true,
  city: true,
  state: true,
  postalCode: true,
  country: true,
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

  async setActive(id: string, isActive: boolean) {
    await this.db.user.update({ where: { id }, data: { isActive } });
    await forgetUser(id);
  }

  async updatePassword(id: string, passwordHash: string) {
    await this.db.user.update({ where: { id }, data: { passwordHash } });
  }

  async setAvatar(id: string, avatarUrl: string | null) {
    await this.db.user.update({ where: { id }, data: { avatarUrl } });
    await forgetUser(id);
  }

  async updateProfile(id: string, profile: ClientProfile): Promise<User> {
    const user = await this.db.user.update({ where: { id }, data: profile, select: publicFields });
    await forgetUser(id);
    return user;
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

  async list(filter: { search?: string; page: number; pageSize: number }) {
    const q = filter.search?.trim();
    const where = {
      role: "USER" as const,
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
          avatarUrl: null,
          dateOfBirth: null,
          gender: null,
          religion: null,
          profession: null,
          addressLine: null,
          city: null,
          state: null,
          postalCode: null,
          country: null,
          passwordHash: null,
          isActive: false,
          deletedAt: at,
        },
      }),
    ]);
    await forgetUser(userId);
  }
}
