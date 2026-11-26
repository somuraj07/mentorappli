import type { Role } from "../domain/role";

/**
 * Which portal each role lives in. Pure and edge-safe: used by middleware.
 *
 * Middleware only sees the role baked into the session token, which goes
 * stale the moment a super admin changes someone's role. So middleware only
 * decides "signed in or not"; which portal a user may enter is decided by the
 * server guards (requirePortal), which read the role fresh from the database.
 * Deciding portals here too would bounce a just-promoted user between
 * /dashboard and /admin forever.
 */

export const HOME_BY_ROLE: Record<Role, string> = {
  USER: "/dashboard",
  MENTOR: "/mentor",
  ADMIN: "/admin",
  SUPER_ADMIN: "/admin",
};

const AUTH_PAGES = ["/login", "/register"];
const USER_PORTAL = ["/dashboard", "/consultants", "/book", "/appointments", "/checkout", "/notifications", "/settings"];
const ADMIN_PORTAL = ["/admin"];
const MENTOR_PORTAL = ["/mentor"];

const matches = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

export type RouteDecision = { type: "allow" } | { type: "login" } | { type: "redirect"; to: string };

export function decideRoute(path: string, role: Role | null): RouteDecision {
  if (matches(path, AUTH_PAGES)) {
    return role ? { type: "redirect", to: HOME_BY_ROLE[role] } : { type: "allow" };
  }

  if (matches(path, ADMIN_PORTAL) || matches(path, MENTOR_PORTAL) || matches(path, USER_PORTAL)) {
    return role ? { type: "allow" } : { type: "login" };
  }

  return { type: "allow" };
}

/**
 * Post-login destination. Auth.js hands us an absolute URL; we keep only its
 * path + query, which makes any host in it irrelevant (no open redirect).
 */
export function safeCallbackUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0) return undefined;
  if (value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) return value;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    return `${url.pathname}${url.search}`;
  } catch {
    return undefined;
  }
}
