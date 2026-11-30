import type { Practice, PracticeWithSchedule } from "../domain/consultant";
import type { AvailabilityWindow } from "../domain/weekly-schedule";

export type PracticeDraft = Partial<Pick<Practice, "chatRate" | "callRate" | "emergencyChatRate" | "emergencyCallRate" | "timezone" | "isActive">>;

export interface PracticeRepository {
  /** The one practice row. Created with defaults if it's somehow missing. */
  get(): Promise<PracticeWithSchedule>;
  /** By the id stored on an appointment or payment. */
  findById(id: string): Promise<PracticeWithSchedule | null>;
  update(id: string, draft: PracticeDraft): Promise<Practice>;
  replaceAvailability(id: string, windows: AvailabilityWindow[]): Promise<void>;
}
