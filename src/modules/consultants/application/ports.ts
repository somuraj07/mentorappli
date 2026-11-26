import type { Consultant, ConsultantWithSchedule } from "../domain/consultant";
import type { AvailabilityWindow } from "../domain/weekly-schedule";

export type ConsultantDraft = Omit<Consultant, "id" | "slug" | "userId">;

export interface ConsultantRepository {
  findById(id: string): Promise<ConsultantWithSchedule | null>;
  findBySlug(slug: string): Promise<ConsultantWithSchedule | null>;
  slugExists(slug: string, exceptId?: string): Promise<boolean>;
  create(draft: ConsultantDraft & { slug: string }): Promise<Consultant>;
  update(id: string, draft: Partial<ConsultantDraft>): Promise<Consultant>;
  replaceAvailability(id: string, windows: AvailabilityWindow[]): Promise<void>;
  findIdByUserId(userId: string): Promise<string | null>;
  /** Unlists the profile run by this login (used when the login is suspended). */
  hideByUserId(userId: string): Promise<void>;
}

export interface ConsultantListItem extends Consultant {
  workingDays: number[];
  upcomingSessions: number;
  login: { email: string; isActive: boolean } | null;
}

export interface ConsultantQueries {
  listActive(): Promise<ConsultantWithSchedule[]>;
  listAll(): Promise<ConsultantListItem[]>;
}
