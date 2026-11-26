import type { NextRequest } from "next/server";
import { logger } from "@/core/logger";
import { canAccessRoom, presentForViewer, sideIn } from "@/modules/chat/application/send-message";
import { roomState, type RoomState } from "@/modules/chat/domain/chat-policy";
import { currentActor } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const dynamic = "force-dynamic";

const POLL_MS = 2_500; // cross-instance fallback; same-instance messages arrive instantly via the hub
const HEARTBEAT_MS = 15_000;
const MAX_LIFETIME_MS = 4 * 60_000; // stay under function time limits; EventSource reconnects on its own

/**
 * Server-Sent Events stream for one chat room.
 *
 *   event: message  data: ChatMessage (JSON)     id: <createdAt ISO>
 *   event: state    data: { state: RoomState }
 *
 * On reconnect the browser sends Last-Event-ID, so the stream resumes after
 * the last message it delivered. Clients de-duplicate by message id.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ appointmentId: string }> }) {
  const { appointmentId } = await params;
  const actor = await currentActor();
  if (!actor) return new Response("Unauthorized", { status: 401 });

  const { repo, hub } = container().chat;
  const room = await repo.findRoom(appointmentId);
  if (!room || room.mode !== "CHAT" || !canAccessRoom(room, actor)) return new Response("Not found", { status: 404 });
  const side = sideIn(room, actor);

  const resumeFrom = request.headers.get("last-event-id") ?? request.nextUrl.searchParams.get("after");
  let cursor: Date | undefined = resumeFrom && !Number.isNaN(Date.parse(resumeFrom)) ? new Date(resumeFrom) : undefined;
  const seenAtCursor = new Set<string>();

  const encoder = new TextEncoder();
  const signal = request.signal;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      let wake: (() => void) | null = null;
      const unsubscribe = hub.subscribe(appointmentId, () => wake?.());

      const close = () => {
        if (closed) return;
        closed = true;
        unsubscribe();
        wake?.();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      signal.addEventListener("abort", close);

      const write = (chunk: string) => {
        if (!closed) controller.enqueue(encoder.encode(chunk));
      };
      const send = (event: string, data: unknown, id?: string) =>
        write(`${id ? `id: ${id}\n` : ""}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

      write("retry: 3000\n\n");

      let lastState: RoomState | null = null;
      let lastBeat = Date.now();
      const startedAt = Date.now();

      try {
        while (!closed && Date.now() - startedAt < MAX_LIFETIME_MS) {
          // 1. New messages since the cursor (on first connect without a cursor: nothing — the page rendered history).
          if (cursor) {
            const batch = await repo.listMessages(appointmentId, { after: cursor });
            for (const m of batch) {
              if (seenAtCursor.has(m.id)) continue;
              send("message", { ...presentForViewer(m, room, side), createdAt: m.createdAt.toISOString() }, m.createdAt.toISOString());
              if (!cursor || m.createdAt.getTime() > cursor.getTime()) {
                cursor = m.createdAt;
                seenAtCursor.clear();
              }
              seenAtCursor.add(m.id);
            }
          } else {
            cursor = new Date();
          }

          // 2. Room state (scheduled → open → ended, or closed by staff).
          const timing = await repo.roomStatus(appointmentId);
          const state = timing ? roomState(timing, new Date()) : "closed";
          if (state !== lastState) {
            send("state", { state });
            lastState = state;
          }

          // 3. Keep proxies from timing the connection out.
          if (Date.now() - lastBeat > HEARTBEAT_MS) {
            write(": ping\n\n");
            lastBeat = Date.now();
          }

          // 4. Sleep until a message is published here, or the poll interval passes.
          await new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, POLL_MS);
            wake = () => {
              clearTimeout(timer);
              resolve();
            };
          });
          wake = null;
        }
      } catch (error) {
        logger.error("chat stream failed", { appointmentId, error });
      } finally {
        close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
