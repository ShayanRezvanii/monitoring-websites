import { AuthError, requireUser } from "@/lib/auth";
import {
  publishMonitorEvent,
  subscribeMonitorEvents,
} from "@/lib/monitoring/events";
import { startMonitoringEngine } from "@/lib/monitoring/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUser();
  } catch (error) {
    if (error instanceof AuthError) {
      return new Response("Unauthorized", { status: 401 });
    }
    return new Response("Error", { status: 500 });
  }

  startMonitoringEngine();

  const encoder = new TextEncoder();
  let cleanup: (() => void) | undefined;
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      send({
        type: "heartbeat",
        timestamp: new Date().toISOString(),
        message: "connected",
      });

      cleanup = subscribeMonitorEvents((event) => send(event));

      heartbeat = setInterval(() => {
        publishMonitorEvent({
          type: "heartbeat",
          timestamp: new Date().toISOString(),
        });
      }, 25_000);
    },
    cancel() {
      cleanup?.();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
