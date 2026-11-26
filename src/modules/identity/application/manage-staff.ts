import { ConflictError, ForbiddenError, InvalidStateError, NotFoundError } from "@/core/errors/app-error";
import { Role } from "../domain/role";
import { normaliseEmail, type User } from "../domain/user";
import type { NewUser, PasswordHasher, UserRepository } from "./ports";

/**
 * Staff administration. Only a super admin reaches these (enforced by the
 * action layer); the rules below protect against locking everyone out.
 */

async function assertNotLastSuperAdmin(users: UserRepository, target: User) {
  if (target.role !== Role.SUPER_ADMIN || !target.isActive) return;
  if ((await users.countByRole(Role.SUPER_ADMIN, { activeOnly: true })) <= 1) {
    throw new InvalidStateError("At least one active super admin must remain.");
  }
}

/** A super admin issues login credentials for a new admin (or super admin). */
export class CreateStaffAccount {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: {
    actorId: string;
    name: string;
    email: string;
    phone?: string;
    password: string;
    role: typeof Role.ADMIN | typeof Role.SUPER_ADMIN;
    timezone: string;
  }): Promise<User> {
    const email = normaliseEmail(input.email);
    if (await this.users.existsByEmail(email)) {
      throw new ConflictError("Someone already uses this email. Change their role from Clients instead.");
    }
    return this.users.create({
      name: input.name.trim(),
      email,
      phone: input.phone,
      timezone: input.timezone,
      passwordHash: await this.hasher.hash(input.password),
      role: input.role,
      createdById: input.actorId,
    });
  }
}

export class ChangeUserRole {
  constructor(private readonly users: UserRepository) {}

  async execute(input: { actorId: string; userId: string; role: Role }): Promise<User> {
    if (input.actorId === input.userId) {
      throw new ForbiddenError("You can't change your own role. Ask another super admin.");
    }
    const target = await this.users.findById(input.userId);
    if (!target) throw new NotFoundError("User");
    if (target.role === input.role) return target;
    // A mentor login is tied to one mentor profile; it's issued and revoked from that profile.
    if (target.role === Role.MENTOR || input.role === Role.MENTOR) {
      throw new ForbiddenError("Mentor logins are managed from the mentor's profile page.");
    }

    await assertNotLastSuperAdmin(this.users, target);
    await this.users.updateRole(input.userId, input.role);
    return { ...target, role: input.role };
  }
}

export class SetUserActive {
  constructor(private readonly users: UserRepository) {}

  async execute(input: { actorId: string; userId: string; isActive: boolean }): Promise<User> {
    if (input.actorId === input.userId) throw new ForbiddenError("You can't suspend your own account.");
    const target = await this.users.findById(input.userId);
    if (!target) throw new NotFoundError("User");
    if (target.isActive === input.isActive) return target;

    if (!input.isActive) await assertNotLastSuperAdmin(this.users, target);
    await this.users.setActive(input.userId, input.isActive);
    return { ...target, isActive: input.isActive };
  }
}

export class ResetPassword {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: { userId: string; password: string }): Promise<User> {
    const target = await this.users.findById(input.userId);
    if (!target) throw new NotFoundError("User");
    await this.users.updatePassword(input.userId, await this.hasher.hash(input.password));
    return target;
  }
}

/** Ports for linking a login to a mentor profile. Implemented in one DB transaction. */
export interface MentorAccountStore {
  findProfile(consultantId: string): Promise<{ id: string; name: string; timezone: string; userId: string | null } | null>;
  /**
   * Creates the MENTOR user and links it to the profile atomically, and hides
   * the profile until the mentor activates it. Throws ConflictError if the
   * profile got a login in the meantime.
   */
  createLinkedMentor(consultantId: string, user: NewUser): Promise<User>;
}

/** A super admin issues sign-in credentials for a mentor profile. */
export class IssueMentorLogin {
  constructor(
    private readonly users: UserRepository,
    private readonly accounts: MentorAccountStore,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: { actorId: string; consultantId: string; email: string; phone?: string; password: string }): Promise<User> {
    const profile = await this.accounts.findProfile(input.consultantId);
    if (!profile) throw new NotFoundError("Mentor");
    if (profile.userId) throw new ConflictError("This mentor already has a login. Reset its password instead.");

    const email = normaliseEmail(input.email);
    if (await this.users.existsByEmail(email)) throw new ConflictError("Someone already uses this email.");

    return this.accounts.createLinkedMentor(profile.id, {
      name: profile.name,
      email,
      phone: input.phone,
      timezone: profile.timezone,
      passwordHash: await this.hasher.hash(input.password),
      role: Role.MENTOR,
      createdById: input.actorId,
    });
  }
}
