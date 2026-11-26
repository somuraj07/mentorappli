import { ConflictError } from "@/core/errors/app-error";
import type { EventBus } from "@/core/events/event-bus";
import { createEvent } from "@/core/events/domain-event";
import { Role } from "../domain/role";
import { normaliseEmail, type User } from "../domain/user";
import type { PasswordHasher, UserRepository } from "./ports";

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
  timezone: string;
  phone?: string;
  /** The policy version shown when they ticked "I'm 18+ and agree". Required: no consent, no account. */
  acceptedTermsVersion: string;
}

export const USER_REGISTERED = "identity.user_registered";

/** Self-service sign-up. Always creates a USER; admins are promoted, never self-registered. */
export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly bus: EventBus,
  ) {}

  async execute(input: RegisterUserInput): Promise<User> {
    const email = normaliseEmail(input.email);

    if (await this.users.existsByEmail(email)) {
      throw new ConflictError("An account with this email already exists. Try signing in instead.");
    }

    const user = await this.users.create({
      name: input.name.trim(),
      email,
      phone: input.phone,
      timezone: input.timezone,
      passwordHash: await this.hasher.hash(input.password),
      role: Role.USER,
      acceptedTermsVersion: input.acceptedTermsVersion,
    });

    await this.bus.publish([createEvent(USER_REGISTERED, user.id, { name: user.name, email: user.email })]);
    return user;
  }
}
