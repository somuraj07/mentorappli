import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/core/logger";
import { currentActor } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const dynamic = "force-dynamic";

const RECHECK_MS = 5_000;

/**
 * Checkout page polls this. It returns what our database says; while the
 * payment is open it also asks the gateway (server-to-server, API key), which
 * makes confirmation work even if a webhook is lost. The browser never
 * decides anything.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const { payments } = container();
  let payment = await payments.repo.findById(id);
  if (!payment || payment.userId !== actor.id) return NextResponse.json({ error: "not found" }, { status: 404 });

  const open = payment.status === "PENDING" || payment.status === "EXPIRED" || (payment.status === "PAID" && !payment.appointmentId);
  const stale = !payment.lastCheckedAt || Date.now() - payment.lastCheckedAt.getTime() > RECHECK_MS;
  if (open && stale) {
    try {
      payment = await payments.settle.run(payment, "poll");
    } catch (error) {
      logger.warn("payment poll could not reach the gateway", { paymentId: id, error });
    }
  }

  return NextResponse.json(
    { status: payment.status, appointmentId: payment.appointmentId, expiresAt: payment.expiresAt?.toISOString() ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
