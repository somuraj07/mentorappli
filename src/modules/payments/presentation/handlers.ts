import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { defineAction } from "@/core/http/action";
import { NotFoundError } from "@/core/errors/app-error";
import { id, requiredText } from "@/core/validation/fields";
import { formatMoney } from "@/lib/format";
import { Role } from "@/modules/identity/domain/role";
import { container } from "@/server/container";

/** Client claims a payment by UTR when the bank alert lacked the reference. */
export const submitUtr = defineAction(
  {
    access: Role.USER,
    input: z.object({ paymentId: id, utr: z.string().trim().regex(/^\d{12}$/, "Enter the 12-digit UTR from your UPI app") }),
  },
  async ({ paymentId, utr }, { actor }) => {
    const result = await container().payments.submitUtr.execute({ userId: actor.id, paymentId, utr });
    revalidatePath(`/checkout/${paymentId}`);
    return {
      data: { status: result.status },
      message: result.status === "PAID" ? "Payment confirmed" : result.message || "We couldn't match that UTR yet. Check it and try again.",
    };
  },
);

/** Super admin records that a refund was sent, or that none is due. */
export const resolveRefund = defineAction(
  {
    access: Role.SUPER_ADMIN,
    input: z.object({
      paymentId: id,
      outcome: z.enum(["REFUNDED", "NONE"]),
      note: requiredText("Note", 500),
    }),
  },
  async ({ paymentId, outcome, note }, { actor }) => {
    const { payments, audit } = container();
    const payment = await payments.repo.findById(paymentId);
    if (!payment) throw new NotFoundError("Payment");
    if (!(await payments.repo.resolveRefund(paymentId, outcome, note))) {
      return { data: undefined, message: "Already resolved" };
    }
    await payments.repo.recordEvent({ paymentId, source: "admin", event: `refund.${outcome.toLowerCase()}`, payload: { by: actor.id, note } });
    await audit.record({
      actorId: actor.id,
      action: outcome === "REFUNDED" ? "payment.refunded" : "payment.refund_waived",
      entityType: "payment",
      entityId: paymentId,
      summary: `${outcome === "REFUNDED" ? "Refunded" : "No refund for"} ${formatMoney(payment.amountMinor)} (payment ${paymentId}): ${note}`,
    });
    revalidatePath("/admin/payments");
    return { data: undefined, message: outcome === "REFUNDED" ? "Marked as refunded" : "Marked as no refund due" };
  },
);
