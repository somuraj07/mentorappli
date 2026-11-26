import { createHash, randomBytes } from "node:crypto";
import { InvalidStateError } from "@/core/errors/app-error";
import { normaliseEmail } from "../domain/user";
import type { PasswordHasher, PasswordResetMailer, PasswordResetTokenStore, UserRepository } from "./ports";

export const RESET_LINK_TTL_MINUTES = 60;
/** At most one reset email per account per this window, so the form can't be used to flood an inbox. */
const RESEND_COOLDOWN_MS = 60_000;

/** Only this hash is stored; the raw token exists in the email alone. */
export const hashResetToken = (token: string) => createHash("sha256").update(token).digest("hex");

interface Clock {
  now(): Date;
}

/**
 * Emails a single-use reset link. Says nothing about whether the email has an
 * account: the caller shows the same confirmation either way.
 */
export class RequestPasswordReset {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: PasswordResetTokenStore,
    private readonly mailer: PasswordResetMailer,
    private readonly clock: Clock,
    private readonly resetUrl: (token: string) => string,
  ) {}

  async execute(email: string): Promise<void> {
    const user = await this.users.findByEmail(normaliseEmail(email));
    if (!user || !user.isActive) return;

    const now = this.clock.now();
    if ((await this.tokens.countIssuedSince(user.id, new Date(now.getTime() - RESEND_COOLDOWN_MS))) > 0) return;

    const token = randomBytes(32).toString("base64url");
    await this.tokens.create({
      userId: user.id,
      tokenHash: hashResetToken(token),
      expiresAt: new Date(now.getTime() + RESET_LINK_TTL_MINUTES * 60_000),
    });
    await this.mailer.sendResetLink({
      to: user.email,
      name: user.name,
      link: this.resetUrl(token),
      expiresInMinutes: RESET_LINK_TTL_MINUTES,
    });
  }
}

const EXPIRED = "This reset link has expired or was already used. Ask for a new one.";

/** Sets a new password from a reset link. */
export class ResetPasswordWithToken {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: PasswordResetTokenStore,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
  ) {}

  /** For the reset page: whether to show the form or the "expired" state. */
  async isUsable(token: string): Promise<boolean> {
    if (!token) return false;
    const found = await this.tokens.findUsable(hashResetToken(token), this.clock.now());
    if (!found) return false;
    const user = await this.users.findById(found.userId);
    return !!user?.isActive;
  }

  /** Returns the account's email so the caller can sign the user straight in. */
  async execute(token: string, password: string): Promise<{ email: string }> {
    const now = this.clock.now();
    const found = token ? await this.tokens.findUsable(hashResetToken(token), now) : null;
    if (!found) throw new InvalidStateError(EXPIRED);

    const user = await this.users.findById(found.userId);
    if (!user || !user.isActive) throw new InvalidStateError(EXPIRED);

    const consumed = await this.tokens.consume(found.id, user.id, await this.hasher.hash(password), now);
    if (!consumed) throw new InvalidStateError(EXPIRED);
    return { email: user.email };
  }
}
