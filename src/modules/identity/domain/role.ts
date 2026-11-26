// Mirrors the Prisma enum, but owned by the domain so business code never
// imports from the persistence layer.
//
//   USER         a client who books mentors
//   MENTOR       runs one mentor profile: activates it, answers its own
//                requests and chats. Login issued by a super admin.
//   ADMIN        staff: handles requests for every mentor, chats with clients
//   SUPER_ADMIN  everything an admin can do, plus issuing staff and mentor
//                credentials, pricing, suspending accounts, payments, audit log
export const Role = {
  USER: "USER",
  MENTOR: "MENTOR",
  ADMIN: "ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const ROLES = Object.values(Role) as Role[];

export const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

/** Anyone who works in the admin portal (sees every mentor). */
export const isStaff = (role: Role | null | undefined): boolean => role === Role.ADMIN || role === Role.SUPER_ADMIN;

export const isSuperAdmin = (role: Role | null | undefined): boolean => role === Role.SUPER_ADMIN;

export const isMentor = (role: Role | null | undefined): boolean => role === Role.MENTOR;

/** Anyone who answers clients: staff for every mentor, a mentor for their own profile. */
export const isOperator = (role: Role | null | undefined): boolean => isStaff(role) || isMentor(role);

export const ROLE_LABEL: Record<Role, string> = {
  USER: "Client",
  MENTOR: "Mentor",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super admin",
};

/**
 * Access levels for pages and actions.
 *   "STAFF"     ADMIN or SUPER_ADMIN
 *   "OPERATOR"  STAFF or MENTOR. Callers must still scope a mentor to their
 *               own profile (see ./scope.ts).
 */
export type AccessLevel = Role | "STAFF" | "OPERATOR";

export function hasAccess(role: Role, level: AccessLevel): boolean {
  if (level === "STAFF") return isStaff(role);
  if (level === "OPERATOR") return isOperator(role);
  return role === level;
}
