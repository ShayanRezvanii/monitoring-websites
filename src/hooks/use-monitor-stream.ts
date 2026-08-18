"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { MonitorEvent } from "@/lib/types";

type Options = {
  onEvent?: (event: MonitorEvent) => void;
};

export function useMonitorStream(options: Options = {}) {
  const queryClient = useQueryClient();
  const onEventRef = useRef(options.onEvent);
  onEventRef.current = options.onEvent;
  const connectedRef = useRef(false);

  useEffect(() => {
    const source = new EventSource("/api/monitoring/events");

    source.onopen = () => {
      connectedRef.current = true;
      queryClient.setQueryData(["sse-connected"], true);
    };

    source.onerror = () => {
      connectedRef.current = false;
      queryClient.setQueryData(["sse-connected"], false);
    };

    source.onmessage = (message) => {
      try {
        const event = JSON.parse(message.data) as MonitorEvent;
        onEventRef.current?.(event);

        if (event.type === "check" || event.type === "heartbeat") {
          void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          void queryClient.invalidateQueries({ queryKey: ["websites"] });
          void queryClient.invalidateQueries({ queryKey: ["analytics"] });
          void queryClient.invalidateQueries({ queryKey: ["website"] });
        }

        if (event.type === "incident") {
          void queryClient.invalidateQueries({ queryKey: ["incidents"] });
          void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        }

        if (event.type === "notification") {
          void queryClient.invalidateQueries({ queryKey: ["notifications"] });
          if (
            event.notification &&
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification(event.notification.title, {
              body: event.notification.message,
            });
          }
        }
      } catch (error) {
        console.error("Failed to parse SSE event", error);
      }
    };

    return () => {
      source.close();
    };
  }, [queryClient]);

  const connected =
    (queryClient.getQueryData(["sse-connected"]) as boolean | undefined) ??
    false;

  return { connected };
}
