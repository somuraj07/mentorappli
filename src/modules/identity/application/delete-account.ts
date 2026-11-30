import { ForbiddenError, InvalidStateError, NotFoundError } from "@/core/errors/app-error";
import { Role } from "../domain/role";
import type { UserRepository } from "./ports";

export interface AccountDeletionStore {
  /** Things that would cost the person money or a session if the account vanished now. */
  blockers(userId: string): Promise<{ openSessions: number; pendingPayments: number; refundsDue: number }>;
  /**
   * Erases personal data in one transaction: name, email, phone, profile (age, gender,
   * religion, profession, address) and password
   * are replaced, notifications deleted, the account deactivated (which also
   * ends every session). Booking and payment records stay, unlinked from the
   * person's identity, for tax and accounting retention.
   */
  anonymise(userId: string, at: Date): Promise<void>;
}

/** A client deletes their own account (right to erasure, DPDP Act s.12). */
export class DeleteOwnAccount {
  constructor(
    private readonly users: UserRepository,
    private readonly store: AccountDeletionStore,
  ) {}

  async execute(input: { userId: string; now: Date }): Promise<void> {
    const user = await this.users.findById(input.userId);
    if (!user) throw new NotFoundError("Account");
    // The admin account runs the business; only client accounts self-delete.
    if (user.role !== Role.USER) throw new ForbiddenError("The admin account can't be deleted from here.");

    const b = await this.store.blockers(user.id);
    if (b.openSessions > 0) {
      throw new InvalidStateError(
        `You have ${b.openSessions} open ${b.openSessions === 1 ? "request or session" : "requests or sessions"}. Cancel ${b.openSessions === 1 ? "it" : "them"} first (paid ones are refunded), then delete your account.`,
      );
    }
    if (b.pendingPayments > 0) {
      throw new InvalidStateError("A payment of yours is still being confirmed. Try again in a few minutes.");
    }
    if (b.refundsDue > 0) {
      throw new InvalidStateError("We still owe you a refund. You can delete your account once it has been sent.");
    }

    await this.store.anonymise(user.id, input.now);
  }
}
