import type { EventBus } from "@/core/events/event-bus";
import { createEvent } from "@/core/events/domain-event";
import { ConflictError } from "@/core/errors/app-error";
import { Role } from "../domain/role";
import { normaliseEmail, type User } from "../domain/user";
import { USER_REGISTERED } from "./register-user";
import type { UserRepository } from "./ports";

export interface GoogleProfile {
  email: string;
  emailVerified: boolean;
  name: string;
  timezone: string;
  /** Policy version shown beside the Google button ("By continuing you agree… and are 18+"). */
  acceptedTermsVersion?: string;
}

/**
 * Google sign-in. Matches an existing account by email (Google vouches for
 * verified addresses) or creates a client account without a password.
 * Returns null when sign-in must be refused.
 */
export class SignInWithGoogle {
  constructor(
    private readonly users: UserRepository,
    private readonly bus: EventBus,
  ) {}

  async execute(profile: GoogleProfile): Promise<User | null> {
    // An unverified Google address could belong to anyone: never link or create on it.
    if (!profile.emailVerified || !profile.email) return null;
    const email = normaliseEmail(profile.email);

    const existing = await this.users.findByEmail(email);
    if (existing) return existing.isActive ? existing : null;

    try {
      const user = await this.users.create({
        name: profile.name.trim().slice(0, 80) || email.split("@")[0],
        email,
        timezone: profile.timezone,
        passwordHash: null,
        role: Role.USER,
        acceptedTermsVersion: profile.acceptedTermsVersion,
      });
      await this.bus.publish([createEvent(USER_REGISTERED, user.id, { name: user.name, email: user.email })]);
      return user;
    } catch (error) {
      // Lost a race with a concurrent sign-up for the same email: use that account.
      if (error instanceof ConflictError) {
        const raced = await this.users.findByEmail(email);
        return raced?.isActive ? raced : null;
      }
      throw error;
    }
  }
}
