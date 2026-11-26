import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/core/logger";
import { container } from "@/server/container";

/**
 * Re-dispatches outbox events that were committed but never published
 * (e.g. the process died between commit and dispatch). Point a scheduler
 * (Vercel Cron, Supabase pg_cron + pg_net) at this with CRON_SECRET.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const replayed = await container().outbox.replayPending();
    return NextResponse.json({ replayed });
  } catch (error) {
    logger.error("outbox replay failed", { error });
    return NextResponse.json({ error: "replay failed" }, { status: 500 });
  }
}
