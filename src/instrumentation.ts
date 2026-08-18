export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startMonitoringEngine } = await import("@/lib/monitoring/engine");
    startMonitoringEngine();
  }
}
