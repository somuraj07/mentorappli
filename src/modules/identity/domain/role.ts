// Mirrors the Prisma enum, but owned by the domain so business code never
// imports from the persistence layer.
//
//   USER   a client who books sessions
//   ADMIN  the one admin account. Runs everything and is also the only
//          mentor: answers requests, chats, calls, prices, hours, payments.
export const Role = {
  USER: "USER",
  ADMIN: "ADMIN",
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const ROLES = Object.values(Role) as Role[];

export const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

export const isAdmin = (role: Role | null | undefined): boolean => role === Role.ADMIN;

export const ROLE_LABEL: Record<Role, string> = {
  USER: "Client",
  ADMIN: "Admin",
};

/** Access levels for pages and actions. */
export type AccessLevel = Role;

export function hasAccess(role: Role, level: AccessLevel): boolean {
  return role === level;
}
