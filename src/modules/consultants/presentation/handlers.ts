import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { defineAction } from "@/core/http/action";
import { deletePublicImage, isOwnPhoto, uploadPublicImage } from "@/core/storage/supabase-storage";
import { checkbox, intFromForm, optionalText, requiredText, tagList } from "@/core/validation/fields";
import { formatMoney } from "@/lib/format";
import { ForbiddenError } from "@/core/errors/app-error";
import { Role } from "@/modules/identity/domain/role";
import { canOperateConsultant } from "@/modules/identity/domain/scope";
import type { Actor } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

/** The profile a mentor action applies to: always the mentor's own. */
function ownProfile(actor: Actor): string {
  if (!actor.consultantId) throw new ForbiddenError("Your login isn't linked to a mentor profile yet. Ask the super admin.");
  return actor.consultantId;
}

function revalidateMentor(consultantId: string) {
  revalidatePath("/mentor", "layout");
  revalidatePath("/admin/consultants", "layout");
  revalidatePath(`/admin/consultants/${consultantId}`);
  revalidatePath("/consultants", "layout");
  revalidatePath("/");
}

/** An <input type="file"> submits an empty File when nothing is chosen. */
const optionalFile = z.preprocess(
  (v) => (v instanceof File && v.size > 0 ? v : undefined),
  z.instanceof(File).optional(),
);

const rupees = (label: string) => intFromForm(label).min(0, `${label} can't be negative`).max(100_000);

const profile = z.object({
  id: optionalText(64),
  name: requiredText("Name", 80),
  headline: requiredText("Headline", 120),
  bio: requiredText("Bio", 3000),
  expertise: tagList("area of expertise", 16),
  languages: tagList("language", 8),
  yearsExperience: intFromForm("Experience").min(0).max(70),
  chatRateRupees: rupees("Chat rate"),
  callRateRupees: rupees("Call rate"),
  timezone: requiredText("Timezone", 64),
  photo: optionalFile,
  removePhoto: checkbox,
  isActive: checkbox,
});

// Mentor profiles and pricing are set up by the super admin.
export const saveConsultant = defineAction({ access: Role.SUPER_ADMIN, input: profile }, async (input, { actor }) => {
  const { id, chatRateRupees, callRateRupees, photo, removePhoto, ...rest } = input;
  const { consultants, audit } = { consultants: container().consultants, audit: container().audit };

  const existing = id ? await consultants.repo.findById(id) : null;
  let avatarUrl: string | null | undefined = undefined; // undefined = unchanged
  if (photo) avatarUrl = await uploadPublicImage(photo, "mentors");
  else if (removePhoto) avatarUrl = null;

  const draft = {
    ...rest,
    chatRate: chatRateRupees * 100,
    callRate: callRateRupees * 100,
    ...(avatarUrl !== undefined ? { avatarUrl } : {}),
  };

  if (!id) {
    const created = await consultants.create.execute({ avatarUrl: null, ...draft });
    await audit.record({
      actorId: actor.id,
      action: "consultant.created",
      entityType: "consultant",
      entityId: created.id,
      summary: `Added mentor ${created.name} (chat ${formatMoney(created.chatRate)}/min, call ${formatMoney(created.callRate)}/min)`,
    });
    revalidatePath("/admin/consultants");
    revalidatePath("/");
    redirect(`/admin/consultants/${created.id}?created=1`);
  }

  const updated = await consultants.update.execute(id, draft);
  if (avatarUrl !== undefined && existing?.avatarUrl && isOwnPhoto(existing.avatarUrl)) {
    await deletePublicImage(existing.avatarUrl);
  }

  const priceChanged = existing && (existing.chatRate !== updated.chatRate || existing.callRate !== updated.callRate);
  await audit.record({
    actorId: actor.id,
    action: priceChanged ? "consultant.pricing_changed" : "consultant.updated",
    entityType: "consultant",
    entityId: id,
    summary: priceChanged
      ? `Changed ${updated.name}'s prices: chat ${formatMoney(existing.chatRate)} → ${formatMoney(updated.chatRate)}/min, call ${formatMoney(existing.callRate)} → ${formatMoney(updated.callRate)}/min`
      : `Updated ${updated.name}'s profile${updated.isActive !== existing?.isActive ? (updated.isActive ? " and listed it" : " and hid it") : ""}`,
  });

  revalidatePath("/admin/consultants");
  revalidatePath(`/admin/consultants/${id}`);
  revalidatePath("/consultants", "layout");
  revalidatePath("/");
  return { data: { avatarUrl: updated.avatarUrl }, message: "Profile saved" };
});

const windowSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  startMinute: z.number().int().min(0).max(1440),
  endMinute: z.number().int().min(0).max(1440),
});

// Hours are set by the super admin, any staff stepping in, or the mentor themselves.
export const saveAvailability = defineAction(
  {
    access: "OPERATOR",
    input: z.object({
      consultantId: z.string().min(1),
      windows: z
        .string()
        .transform((raw, ctx) => {
          try {
            return JSON.parse(raw) as unknown;
          } catch {
            ctx.addIssue({ code: "custom", message: "Malformed schedule" });
            return z.NEVER;
          }
        })
        .pipe(z.array(windowSchema).max(50)),
    }),
  },
  async ({ consultantId, windows }, { actor }) => {
    if (!canOperateConsultant(actor, consultantId)) throw new ForbiddenError();
    await container().consultants.setAvailability.execute(consultantId, windows);
    const c = await container().consultants.repo.findById(consultantId);
    await container().audit.record({
      actorId: actor.id,
      action: "consultant.hours_changed",
      entityType: "consultant",
      entityId: consultantId,
      summary: `Updated ${c?.name ?? "a mentor"}'s working hours`,
    });
    revalidateMentor(consultantId);
    return { data: undefined, message: "Working hours saved" };
  },
);

// ── Mentor self-service ────────────────────────────────────────────────────

/** The mentor switches their own profile live (clients can book) or hides it. */
export const setMyListing = defineAction(
  { access: Role.MENTOR, input: z.object({ listed: z.preprocess((v) => v === true || v === "true", z.boolean()) }) },
  async ({ listed }, { actor }) => {
    const consultantId = ownProfile(actor);
    const c = await container().consultants.setListing.execute(consultantId, listed);
    await container().audit.record({
      actorId: actor.id,
      action: listed ? "consultant.activated_by_mentor" : "consultant.paused_by_mentor",
      entityType: "consultant",
      entityId: consultantId,
      summary: `${c.name} ${listed ? "activated their profile" : "paused their profile"}`,
    });
    revalidateMentor(consultantId);
    return { data: { listed: c.isActive }, message: listed ? "You're live. Clients can book you now." : "Profile paused. Clients can't book you." };
  },
);

export const saveMyProfile = defineAction(
  {
    access: Role.MENTOR,
    input: z.object({
      headline: requiredText("Headline", 120),
      bio: requiredText("Bio", 3000),
      expertise: tagList("area of expertise", 16),
      languages: tagList("language", 8),
    }),
  },
  async (input, { actor }) => {
    const consultantId = ownProfile(actor);
    const c = await container().consultants.updateMentorProfile.execute(consultantId, input);
    await container().audit.record({
      actorId: actor.id,
      action: "consultant.updated_by_mentor",
      entityType: "consultant",
      entityId: consultantId,
      summary: `${c.name} updated their profile`,
    });
    revalidateMentor(consultantId);
    return { data: undefined, message: "Profile saved" };
  },
);
