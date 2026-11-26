import type { Role } from "./role";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  timezone: string;
  isActive: boolean;
  createdAt: Date;
}

export interface UserWithCredentials extends User {
  /** Null for accounts created through Google until the owner sets a password. */
  passwordHash: string | null;
}

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

export const PASSWORD_MIN_LENGTH = 8;
