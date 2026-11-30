import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { defineAction } from "@/core/http/action";
import { NotFoundError } from "@/core/errors/app-error";
import { wallClockToInstant } from "@/core/time/zoned";
import { checkbox, dateKey, id, intFromForm, isoInstant, optionalText, requiredText } from "@/core/validation/fields";
import { formatDateTime, formatMoney } from "@/lib/format";
import { isMentorshipCategory, MENTORSHIP_CATEGORIES } from "@/modules/consultants/domain/consultant";
import { Role } from "@/modules/identity/domain/role";
import type { Actor } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";
import { MeetingProvider } from "../domain/meeting-link";
import { BookingPolicy } from "../domain/policy";

const duration = intFromForm("Duration").refine(
  (n) => (BookingPolicy.durations as readonly number[]).includes(n),
  "Choose a supported session length",
);

const timeOfDay = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Pick a time")
  .transform((v) => {
    const [h, m] = v.split(":").map(Number);
    return h * 60 + m;
  });

/** Records an admin action against an appointment in the audit log. */
async function auditAppointment(actor: Actor, appointmentId: string, action: string, verb: string) {
  const a = await container().appointments.queries.getForAdmin(appointmentId);
  await container().audit.record({
    actorId: actor.id,
    action,
    entityType: "appointment",
    entityId: appointmentId,
    summary: a
      ? `${verb} ${a.mode === "CHAT" ? "chat" : "call"} “${a.topic}” — ${a.client.name}${
          a.scheduledStart ? `, ${formatDateTime(a.scheduledStart, actor.timezone)}` : ""
        } (${formatMoney(a.priceMinor)})`
      : `${verb} appointment ${appointmentId}`,
  });
}

async function loadAppointment(appointmentId: string) {
  const a = await container().appointments.queries.getForAdmin(appointmentId);
  if (!a) throw new NotFoundError("Appointment");
  return a;
}

function revalidateAppointment(appointmentId: string) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/appointments/${appointmentId}`);
  revalidatePath("/appointments");
  revalidatePath("/dashboard");
}

// ── Client actions ─────────────────────────────────────────────────────────

/** The offered times arrive as one JSON field (a list of ISO instants). */
const startsField = z
  .string()
  .default("[]")
  .transform((raw, ctx) => {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Pick your times again" });
      return z.NEVER;
    }
  })
  .pipe(z.array(isoInstant).max(BookingPolicy.maxPreferredSlots, `Pick up to ${BookingPolicy.maxPreferredSlots} times`));

export const requestAppointment = defineAction(
  {
    access: Role.USER,
    input: z
      .object({
        kind: z.enum(["STANDARD", "EMERGENCY"]).default("STANDARD"),
        mode: z.enum(["CHAT", "CALL"], { error: "Choose chat or call" }),
        starts: startsField,
        durationMinutes: duration,
      topic: z.string().refine(isMentorshipCategory, `Pick one of: ${MENTORSHIP_CATEGORIES.slice(0, 3).join(", ")}…`),
        details: optionalText(2000).transform((v) => v ?? null),
      })
      .refine((v) => v.kind === "EMERGENCY" || v.starts.length > 0, { path: ["starts"], message: "Pick at least one date and time" }),
  },
  async (input, { actor }) => {
    // Paid sessions go to UPI checkout; the request reaches the admin only
    // after the backend confirms the payment. Free sessions are created now.
    const { id: consultantId } = await container().practice.repo.get();
    const result = await container().payments.startCheckout.execute({
      ...input,
      consultantId,
      userId: actor.id,
      customer: actor.id,
    });
    revalidatePath("/appointments");
    revalidatePath("/dashboard");
    if (result.kind === "free") redirect(`/appointments/${result.appointmentId}?requested=1`);
    redirect(`/checkout/${result.paymentId}`);
  },
);

export const getBookableSlots = defineAction(
  {
    access: Role.USER,
    input: z.object({ date: dateKey, durationMinutes: duration }),
  },
  async ({ date, durationMinutes }) => {
    const { id: consultantId } = await container().practice.repo.get();
    const slots = await container().appointments.bookableSlots.execute({ consultantId, dateKey: date, durationMinutes });
    return slots.map((s) => ({ start: s.start.toISOString(), available: s.available }));
  },
);

export const cancelMyAppointment = defineAction(
  {
    access: Role.USER,
    input: z.object({ appointmentId: id, reason: optionalText(500).transform((v) => v ?? null) }),
  },
  async ({ appointmentId, reason }, { actor }) => {
    await container().appointments.cancel.execute({ appointmentId, reason, actor });
    revalidateAppointment(appointmentId);
    return { data: undefined, message: "Appointment cancelled" };
  },
);

// ── Admin actions ──────────────────────────────────────────────────────────

const scheduleInput = z.object({
  appointmentId: id,
  date: dateKey,
  time: timeOfDay,
  durationMinutes: duration,
});

export const checkSlotAvailability = defineAction({ access: Role.ADMIN, input: scheduleInput }, async (input, { actor }) => {
  const appointment = await loadAppointment(input.appointmentId);

  const report = await container().appointments.checkAvailability.execute({
    consultantId: appointment.consultant.id,
    start: wallClockToInstant(input.date, input.time, actor.timezone),
    durationMinutes: input.durationMinutes,
    excludeAppointmentId: appointment.id,
  });

  return {
    ...report,
    conflicts: report.conflicts.map((c) => ({ ...c, start: c.start.toISOString(), end: c.end.toISOString() })),
  };
});

export const scheduleAppointment = defineAction(
  {
    access: Role.ADMIN,
    input: scheduleInput.extend({
      version: intFromForm("Version"),
      // Required for calls only; the use case enforces that by session mode.
      meetingProvider: z.preprocess((v) => (v === "" ? undefined : v), z.enum(MeetingProvider).optional()),
      meetingUrl: optionalText(500),
      note: optionalText(1000).transform((v) => v ?? null),
      allowOutsideHours: checkbox,
      /** Emergency: start the session right away instead of at date/time. */
      startNow: checkbox,
    }),
  },
  async (input, { actor }) => {
    const appointment = await loadAppointment(input.appointmentId);
    const startNow = input.startNow && appointment.kind === "EMERGENCY";
    const result = await container().appointments.schedule.execute({
      appointmentId: input.appointmentId,
      expectedVersion: input.version,
      start: startNow ? new Date() : wallClockToInstant(input.date, input.time, actor.timezone),
      durationMinutes: input.durationMinutes,
      meetingProvider: input.meetingProvider,
      meetingUrl: input.meetingUrl,
      note: input.note,
      // An emergency accepted now may fall outside the weekly hours: that is the point of it.
      allowOutsideHours: input.allowOutsideHours || startNow,
    });
    await auditAppointment(
      actor,
      input.appointmentId,
      result.status === "confirmed" ? "appointment.confirmed" : "appointment.rescheduled",
      result.status === "confirmed" ? "Confirmed" : "Rescheduled",
    );
    revalidateAppointment(input.appointmentId);
    return {
      data: result,
      message: result.status === "confirmed" ? "Confirmed. The client has been notified." : "Session updated. The client has been notified.",
    };
  },
);

export const declineAppointment = defineAction(
  {
    access: Role.ADMIN,
    input: z.object({ appointmentId: id, version: intFromForm("Version"), reason: requiredText("Reason", 500) }),
  },
  async ({ appointmentId, version, reason }, { actor }) => {
    await loadAppointment(appointmentId);
    await container().appointments.decline.execute({ appointmentId, expectedVersion: version, reason });
    await auditAppointment(actor, appointmentId, "appointment.declined", "Declined");
    revalidateAppointment(appointmentId);
    return { data: undefined, message: "Request declined" };
  },
);

export const cancelAppointmentAsAdmin = defineAction(
  {
    access: Role.ADMIN,
    input: z.object({ appointmentId: id, version: intFromForm("Version"), reason: requiredText("Reason", 500) }),
  },
  async ({ appointmentId, version, reason }, { actor }) => {
    await loadAppointment(appointmentId);
    await container().appointments.cancel.execute({ appointmentId, expectedVersion: version, reason, actor });
    await auditAppointment(actor, appointmentId, "appointment.cancelled", "Cancelled");
    revalidateAppointment(appointmentId);
    return { data: undefined, message: "Session cancelled" };
  },
);

export const completeAppointment = defineAction(
  {
    access: Role.ADMIN,
    input: z.object({ appointmentId: id, version: intFromForm("Version") }),
  },
  async ({ appointmentId, version }, { actor }) => {
    await loadAppointment(appointmentId);
    await container().appointments.complete.execute({ appointmentId, expectedVersion: version });
    await auditAppointment(actor, appointmentId, "appointment.completed", "Completed");
    revalidateAppointment(appointmentId);
    return { data: undefined, message: "Marked as completed" };
  },
);
