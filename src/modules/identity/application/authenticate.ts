import { normaliseEmail, type User } from "../domain/user";
import type { PasswordHasher, UserRepository } from "./ports";

// A real bcrypt hash of a random string. Verifying against it when the email
// is unknown keeps response time flat, so the login form can't be used to
// enumerate which emails have accounts.
const DUMMY_HASH = "$2b$12$/wiJOX0qT82ViVc4w8yjQOez2efwPA11BhgtBmqM29Vq8lMd2TDJO";

export class Authenticate {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  /** Returns the user on success, null on any credential failure. Never says which part was wrong. */
  async execute(email: string, password: string): Promise<User | null> {
    const record = await this.users.findByEmailWithCredentials(normaliseEmail(email));
    const valid = await this.hasher.verify(password, record?.passwordHash ?? DUMMY_HASH);
    // Suspended accounts fail exactly like a wrong password.
    // Google-only accounts have no password yet: they fail like a wrong password.
    if (!record || !record.passwordHash || !valid || !record.isActive) return null;

    const { passwordHash: _omit, ...user } = record;
    return user;
  }
}
