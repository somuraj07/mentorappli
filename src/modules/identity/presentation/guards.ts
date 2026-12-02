import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { ForbiddenError, UnauthenticatedError } from "@/core/errors/app-error";
import { container } from "@/server/container";
import { hasAccess, type AccessLevel } from "../domain/role";
import { cachedActor } from "../infrastructure/actor-cache";
import type { User } from "../domain/user";
import { HOME_BY_ROLE } from "./routing-policy";
import { auth } from "./auth";

export type Actor = Pick<User, "id" | "name" | "email" | "role" | "timezone">;

/**
 * Resolves the session to a user record, once per request.
 * The JWT only proves identity; role, existence and suspension come from the
 * database (memoised for a few seconds, see actor-cache.ts; user writes drop
 * the entry, so suspensions still apply on the next request).
 */
export const currentActor = cache(async (): Promise<Actor | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const users = container().identity.users;
  const user = await cachedActor(id, (uid) => users.findById(uid));
  if (!user || !user.isActive) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, timezone: user.timezone };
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
    // A client on an admin page (or the admin on a client page) goes home.
    redirect(HOME_BY_ROLE[actor.role]);
  }
  return actor;
}
