import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth";
import { runMonitoringCycle, startMonitoringEngine } from "@/lib/monitoring/engine";

export async function POST() {
  try {
    await requireUser();
    startMonitoringEngine();
    await runMonitoringCycle();
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to run checks" }, { status: 500 });
  }
}
