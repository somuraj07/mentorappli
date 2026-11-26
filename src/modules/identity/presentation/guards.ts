import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { ForbiddenError, UnauthenticatedError } from "@/core/errors/app-error";
import { container } from "@/server/container";
import { hasAccess, Role, type AccessLevel } from "../domain/role";
import type { User } from "../domain/user";
import { HOME_BY_ROLE } from "./routing-policy";
import { auth } from "./auth";

export type Actor = Pick<User, "id" | "name" | "email" | "role" | "timezone"> & {
  /** The mentor profile a MENTOR runs; null for every other role. */
  consultantId: string | null;
};

/**
 * Resolves the session to a *fresh* user record, once per request.
 * The JWT only proves identity; role, existence and suspension come from the
 * database, so demotions and suspensions take effect immediately.
 */
export const currentActor = cache(async (): Promise<Actor | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const user = await container().identity.users.findById(id);
  if (!user || !user.isActive) return null;
  const consultantId = user.role === Role.MENTOR ? await container().consultants.repo.findIdByUserId(user.id) : null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, timezone: user.timezone, consultantId };
});

/** For server actions and use-case boundaries: throws AppErrors. */
export async function requireActor(options: { access?: AccessLevel }): Promise<Actor>;
export async function requireActor(options: { optional: true }): Promise<Actor | null>;
export async function requireActor(options: { access?: AccessLevel; optional?: boolean }): Promise<Actor | null> {
  const actor = await currentActor();
  if (!actor) {
    if (options.optional) return null;
    throw new UnauthenticatedError();
  }
  if (options.access && !hasAccess(actor.role, options.access)) throw new ForbiddenError();
  return actor;
}

/** For layouts and pages: redirects instead of throwing. */
export async function requirePortal(access: AccessLevel): Promise<Actor> {
  const actor = await currentActor();
  if (!actor) redirect("/login");
  if (!hasAccess(actor.role, access)) {
    // A plain admin on a super-admin page goes back to the admin home.
    redirect(HOME_BY_ROLE[actor.role]);
  }
  return actor;
}
