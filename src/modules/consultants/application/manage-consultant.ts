import { NotFoundError, ValidationError } from "@/core/errors/app-error";
import { isValidTimeZone } from "@/core/time/zoned";
import { slugify, type Consultant } from "../domain/consultant";
import { WeeklySchedule, type AvailabilityWindow } from "../domain/weekly-schedule";
import type { ConsultantDraft, ConsultantRepository } from "./ports";

function assertTimeZone(tz: string) {
  if (!isValidTimeZone(tz)) throw new ValidationError("Unknown timezone.", { timezone: ["Unknown timezone"] });
}

export class CreateConsultant {
  constructor(private readonly consultants: ConsultantRepository) {}

  async execute(draft: ConsultantDraft): Promise<Consultant> {
    assertTimeZone(draft.timezone);
    const slug = await this.uniqueSlug(draft.name);
    return this.consultants.create({ ...draft, slug });
  }

  private async uniqueSlug(name: string): Promise<string> {
    const base = slugify(name) || "consultant";
    let candidate = base;
    for (let n = 2; await this.consultants.slugExists(candidate); n++) candidate = `${base}-${n}`;
    return candidate;
  }
}

export class UpdateConsultant {
  constructor(private readonly consultants: ConsultantRepository) {}

  async execute(id: string, draft: Partial<ConsultantDraft>): Promise<Consultant> {
    if (draft.timezone) assertTimeZone(draft.timezone);
    if (!(await this.consultants.findById(id))) throw new NotFoundError("Mentor");
    return this.consultants.update(id, draft);
  }
}

export class SetConsultantAvailability {
  constructor(private readonly consultants: ConsultantRepository) {}

  async execute(id: string, windows: AvailabilityWindow[]): Promise<void> {
    const consultant = await this.consultants.findById(id);
    if (!consultant) throw new NotFoundError("Mentor");

    // Validates overlaps and ranges; throws ValidationError with per-day messages.
    const schedule = WeeklySchedule.create(windows, consultant.timezone);
    await this.consultants.replaceAvailability(id, [...schedule.windows]);
  }
}
