import type { Db } from "@/core/db/prisma";
import type { PasswordResetTokenStore } from "../application/ports";

export class PrismaPasswordResetTokens implements PasswordResetTokenStore {
  constructor(private readonly db: Db) {}

  async create(token: { userId: string; tokenHash: string; expiresAt: Date }) {
    await this.db.passwordResetToken.create({ data: token });
  }

  countIssuedSince(userId: string, since: Date) {
    return this.db.passwordResetToken.count({ where: { userId, createdAt: { gte: since } } });
  }

  findUsable(tokenHash: string, now: Date) {
    return this.db.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
      select: { id: true, userId: true },
    });
  }

  async consume(tokenId: string, userId: string, passwordHash: string, now: Date) {
    return this.db.$transaction(async (tx) => {
      // The conditional update is the lock: of two concurrent uses, only one sees count 1.
      const { count } = await tx.passwordResetToken.updateMany({
        where: { id: tokenId, userId, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (count === 0) return false;

      await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      await tx.passwordResetToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });
      return true;
    });
  }
}
