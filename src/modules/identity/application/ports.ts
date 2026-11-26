import type { Role } from "../domain/role";
import type { User, UserWithCredentials } from "../domain/user";

export interface NewUser {
  name: string;
  email: string;
  /** Null when the account signs in through Google only. */
  passwordHash: string | null;
  timezone: string;
  phone?: string;
  role: Role;
  createdById?: string;
  /** Policy version the person agreed to (terms, privacy, 18+). Stored with the time of agreement. */
  acceptedTermsVersion?: string;
}

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByEmailWithCredentials(email: string): Promise<UserWithCredentials | null>;
  existsByEmail(email: string): Promise<boolean>;
  create(user: NewUser): Promise<User>;
  updateRole(id: string, role: Role): Promise<void>;
  countByRole(role: Role, options?: { activeOnly?: boolean }): Promise<number>;
  setActive(id: string, isActive: boolean): Promise<void>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
  listIdsByRole(role: Role): Promise<{ id: string; email: string }[]>;
}

export interface PasswordResetTokenStore {
  create(token: { userId: string; tokenHash: string; expiresAt: Date }): Promise<void>;
  /** Tokens issued to this user since the given time, used or not. Throttles reset emails. */
  countIssuedSince(userId: string, since: Date): Promise<number>;
  /** The unused, unexpired token with this hash. */
  findUsable(tokenHash: string, now: Date): Promise<{ id: string; userId: string } | null>;
  /**
   * Atomically marks the token used, sets the new password and voids the
   * user's other outstanding tokens. False when the token was already spent.
   */
  consume(tokenId: string, userId: string, passwordHash: string, now: Date): Promise<boolean>;
}

export interface PasswordResetMailer {
  sendResetLink(message: { to: string; name: string; link: string; expiresInMinutes: number }): Promise<void>;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}
