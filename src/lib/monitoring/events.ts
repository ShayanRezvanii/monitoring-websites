import type { MonitorEvent } from "@/lib/types";

type Listener = (event: MonitorEvent) => void;

const globalStore = globalThis as unknown as {
  __monitorListeners?: Set<Listener>;
};

function getListeners() {
  if (!globalStore.__monitorListeners) {
    globalStore.__monitorListeners = new Set();
  }
  return globalStore.__monitorListeners;
}

export function subscribeMonitorEvents(listener: Listener) {
  const listeners = getListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishMonitorEvent(event: MonitorEvent) {
  const listeners = getListeners();
  for (const listener of listeners) {
    try {
      listener(event);
    } catch (error) {
      console.error("Monitor event listener failed", error);
    }
  }
}
