import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/core/logger";
import { verifyUpiSignature } from "@/modules/payments/infrastructure/webhook-signature";
import { container } from "@/server/container";

export const dynamic = "force-dynamic";

/**
 * Webhook from the codemode-upi-pay gateway (events: payment.paid, payment.underpaid).
 *
 *   1. Verify X-Upi-Signature (HMAC-SHA256 of "<t>.<raw body>", 5-minute window)
 *      over the raw bytes. Bad signature → 400, nothing touched.
 *   2. Log the delivery in payment_events.
 *   3. Do NOT trust the body's status or amount. Re-read the payment from the
 *      gateway with the server API key; that reading settles the payment.
 *
 * Status codes drive the gateway's retries (3 attempts: now, +2 s, +8 s):
 *   200  processed, already processed, or not ours (acknowledged, no retry)
 *   400  invalid signature or malformed body (no retry would help)
 *   500  our side failed → the gateway retries; the reconcile cron is the backstop
 */
export async function POST(request: NextRequest) {
  const secret = process.env.UPI_WEBHOOK_SECRET ?? "";
  const raw = await request.text();
  const signature = request.headers.get("x-upi-signature");
  const eventName = request.headers.get("x-upi-event") ?? "unknown";
  const { payments } = container();

  if (!secret) {
    logger.error("UPI webhook received but UPI_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "webhook not configured" }, { status: 500 });
  }

  const valid = verifyUpiSignature(raw, signature, secret);
  let body: { event?: string; data?: { id?: string; orderId?: string } } | null = null;
  try {
    body = JSON.parse(raw);
  } catch {
    /* handled below */
  }

  if (!valid) {
    logger.warn("UPI webhook with invalid signature", { event: eventName });
    await payments.repo
      .recordEvent({ paymentId: null, source: "webhook", event: `rejected.${eventName}`, signatureValid: false, payload: { headerPresent: !!signature, length: raw.length } })
      .catch(() => undefined);
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  const providerId = body?.data?.id;
  if (!providerId || typeof providerId !== "string") {
    return NextResponse.json({ error: "malformed payload" }, { status: 400 });
  }

  try {
    const payment = await payments.repo.findByProviderId(providerId);
    await payments.repo.recordEvent({ paymentId: payment?.id ?? null, source: "webhook", event: body?.event ?? eventName, signatureValid: true, payload: body });
    if (!payment) {
      // One of our orders whose gateway id was never saved (crash right after
      // creating it at the gateway): real money with no link. A human resolves it.
      const orderId = typeof body?.data?.orderId === "string" ? body.data.orderId : null;
      const orphan = orderId ? await payments.repo.findById(orderId) : null;
      if (orphan) {
        logger.error("UPI webhook for an order without a gateway id", { providerId, orderId });
        await payments.notifier.needsAttention({
          title: "UPI payment needs manual matching",
          body: `Gateway payment ${providerId} (${body?.event ?? eventName}) belongs to order ${orderId}, which never recorded its gateway id. Check the gateway and book or refund manually.`,
          paymentId: orphan.id,
        });
        return NextResponse.json({ ok: true, flagged: "manual review" });
      }
      // Signed by our gateway but not an order of ours (e.g. another app on the same gateway).
      logger.warn("UPI webhook for unknown payment", { providerId });
      return NextResponse.json({ ok: true, ignored: "unknown payment" });
    }

    const after = await payments.settle.run(payment, "webhook");
    return NextResponse.json({ ok: true, status: after.status, booked: !!after.appointmentId });
  } catch (error) {
    logger.error("UPI webhook processing failed", { providerId, error });
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}
