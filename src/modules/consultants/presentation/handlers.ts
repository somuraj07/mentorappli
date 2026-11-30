import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { defineAction } from "@/core/http/action";
import { checkbox, intFromForm, requiredText } from "@/core/validation/fields";
import { formatMoney } from "@/lib/format";
import { Role } from "@/modules/identity/domain/role";
import { container } from "@/server/container";

function revalidatePractice() {
  revalidatePath("/admin", "layout");
  revalidatePath("/book");
  revalidatePath("/dashboard");
  revalidatePath("/");
}

const rupees = (label: string) => intFromForm(label).min(0, `${label} can't be negative`).max(100_000);

/** Prices, timezone and whether bookings are open. */
export const savePractice = defineAction(
  {
    access: Role.ADMIN,
    input: z.object({
      chatRateRupees: rupees("Chat rate"),
      callRateRupees: rupees("Call rate"),
      emergencyChatRateRupees: rupees("Emergency chat rate"),
      emergencyCallRateRupees: rupees("Emergency call rate"),
      timezone: requiredText("Timezone", 64),
      isActive: checkbox,
    }),
  },
  async ({ chatRateRupees, callRateRupees, emergencyChatRateRupees, emergencyCallRateRupees, timezone, isActive }, { actor }) => {
    const { before, after } = await container().practice.update.execute({
      chatRate: chatRateRupees * 100,
      callRate: callRateRupees * 100,
      emergencyChatRate: emergencyChatRateRupees * 100,
      emergencyCallRate: emergencyCallRateRupees * 100,
      timezone,
      isActive,
    });

    const changes: string[] = [];
    if (before.chatRate !== after.chatRate || before.callRate !== after.callRate) {
      changes.push(
        `prices: chat ${formatMoney(before.chatRate)} → ${formatMoney(after.chatRate)}/min, call ${formatMoney(before.callRate)} → ${formatMoney(after.callRate)}/min`,
      );
    }
    if (before.emergencyChatRate !== after.emergencyChatRate || before.emergencyCallRate !== after.emergencyCallRate) {
      changes.push(
        `emergency prices: chat ${formatMoney(before.emergencyChatRate)} → ${formatMoney(after.emergencyChatRate)}/min, call ${formatMoney(before.emergencyCallRate)} → ${formatMoney(after.emergencyCallRate)}/min`,
      );
    }
    if (before.timezone !== after.timezone) changes.push(`timezone ${before.timezone} → ${after.timezone}`);
    if (before.isActive !== after.isActive) changes.push(after.isActive ? "opened bookings" : "closed bookings");

    if (changes.length) {
      await container().audit.record({
        actorId: actor.id,
        action: before.isActive !== after.isActive ? (after.isActive ? "practice.opened" : "practice.closed") : "practice.updated",
        entityType: "practice",
        entityId: after.id,
        summary: `Changed ${changes.join("; ")}`,
      });
    }
    revalidatePractice();
    return { data: undefined, message: after.isActive ? "Saved. Clients can book." : "Saved. Bookings are closed." };
  },
);

const windowSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  startMinute: z.number().int().min(0).max(1440),
  endMinute: z.number().int().min(0).max(1440),
});

export const saveAvailability = defineAction(
  {
    access: Role.ADMIN,
    input: z.object({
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
  async ({ windows }, { actor }) => {
    await container().practice.setAvailability.execute(windows);
    const practice = await container().practice.repo.get();
    await container().audit.record({
      actorId: actor.id,
      action: "practice.hours_changed",
      entityType: "practice",
      entityId: practice.id,
      summary: "Updated working hours",
    });
    revalidatePractice();
    return { data: undefined, message: "Working hours saved" };
  },
);
