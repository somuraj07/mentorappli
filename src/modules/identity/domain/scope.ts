import { isMentor, isStaff, type Role } from "./role";

/** Who is acting, as far as mentor scoping is concerned. */
export interface ScopedActor {
  id: string;
  role: Role;
  /** The profile a MENTOR runs; null for everyone else. */
  consultantId: string | null;
}

/**
 * Whether the actor may run a mentor's requests, sessions, chats and hours.
 * Staff can run every mentor (a super admin steps in when a mentor is away);
 * a mentor only their own profile.
 */
export function canOperateConsultant(actor: ScopedActor, consultantId: string): boolean {
  if (isStaff(actor.role)) return true;
  return isMentor(actor.role) && actor.consultantId !== null && actor.consultantId === consultantId;
}

/** The consultant filter to apply to lists: undefined = every mentor. */
export function consultantScope(actor: ScopedActor): string | undefined {
  if (isStaff(actor.role)) return undefined;
  // A mentor without a linked profile sees nothing rather than everything.
  return actor.consultantId ?? "__none__";
}
