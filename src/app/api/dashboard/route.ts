import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth";
import {
  getDashboardStats,
  getErrorTimeline,
  getResponseTimeSeries,
  getUptimeSeries,
} from "@/lib/analytics";

export async function GET() {
  try {
    const user = await requireUser();
    const [stats, responseSeries, uptimeSeries, errorTimeline] =
      await Promise.all([
        getDashboardStats(user.id),
        getResponseTimeSeries(user.id, 24),
        getUptimeSeries(user.id, 7),
        getErrorTimeline(user.id, 24),
      ]);

    return NextResponse.json({
      stats,
      responseSeries,
      uptimeSeries,
      errorTimeline,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
