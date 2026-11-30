import { ForbiddenError, NotFoundError } from "@/core/errors/app-error";
import { Role } from "../domain/role";
import type { User } from "../domain/user";
import type { PasswordHasher, UserRepository } from "./ports";

/**
 * Client account administration. Only the admin reaches these (enforced by
 * the action layer). The admin account itself is never a target, so the one
 * person who runs the business can't lock themselves out.
 */

async function loadClient(users: UserRepository, actorId: string, userId: string): Promise<User> {
  if (actorId === userId) throw new ForbiddenError("You can't do that to your own account.");
  const target = await users.findById(userId);
  if (!target) throw new NotFoundError("User");
  if (target.role !== Role.USER) throw new ForbiddenError("Only client accounts can be changed here.");
  return target;
}

export class SetUserActive {
  constructor(private readonly users: UserRepository) {}

  async execute(input: { actorId: string; userId: string; isActive: boolean }): Promise<User> {
    const target = await loadClient(this.users, input.actorId, input.userId);
    if (target.isActive === input.isActive) return target;
    await this.users.setActive(input.userId, input.isActive);
    return { ...target, isActive: input.isActive };
  }
}

export class ResetPassword {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: { actorId: string; userId: string; password: string }): Promise<User> {
    const target = await loadClient(this.users, input.actorId, input.userId);
    await this.users.updatePassword(input.userId, await this.hasher.hash(input.password));
    return target;
  }
}
