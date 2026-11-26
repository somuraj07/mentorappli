import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/core/logger";
import { container } from "@/server/container";

export const dynamic = "force-dynamic";

/**
 * Safety net for missed webhooks: re-reads open UPI payments from the gateway
 * and retries bookings for paid ones. Call every 1–2 minutes with CRON_SECRET.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await container().payments.reconcile.execute());
  } catch (error) {
    logger.error("payment reconcile failed", { error });
    return NextResponse.json({ error: "reconcile failed" }, { status: 500 });
  }
}
