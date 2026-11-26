import { NotFoundError, ValidationError } from "@/core/errors/app-error";
import type { Consultant } from "../domain/consultant";
import type { ConsultantRepository } from "./ports";

/**
 * What a mentor changes on their own profile. Pricing, name and timezone stay
 * with the super admin (it's their business); the mentor controls whether
 * they're live, how they describe themselves and their hours.
 */
export class SetMentorListing {
  constructor(private readonly consultants: ConsultantRepository) {}

  async execute(consultantId: string, listed: boolean): Promise<Consultant> {
    const consultant = await this.consultants.findById(consultantId);
    if (!consultant) throw new NotFoundError("Mentor");
    if (consultant.isActive === listed) return consultant;
    if (listed && consultant.availability.length === 0) {
      throw new ValidationError("Add your working hours before activating your profile. Clients can only book inside them.");
    }
    return this.consultants.update(consultantId, { isActive: listed });
  }
}

export class UpdateMentorProfile {
  constructor(private readonly consultants: ConsultantRepository) {}

  async execute(
    consultantId: string,
    draft: { headline: string; bio: string; expertise: string[]; languages: string[] },
  ): Promise<Consultant> {
    if (!(await this.consultants.findById(consultantId))) throw new NotFoundError("Mentor");
    return this.consultants.update(consultantId, draft);
  }
}
