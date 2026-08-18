import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { websiteSchema } from "@/lib/validations";
import { getWebsitesWithMetrics } from "@/lib/analytics";
import { normalizeUrl } from "@/lib/utils";
import { runMonitoringCycle } from "@/lib/monitoring/engine";

export async function GET() {
  try {
    const user = await requireUser();
    const websites = await getWebsitesWithMetrics(user.id);
    return NextResponse.json(websites);
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load websites" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = websiteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const prisma = await db();
    const website = await prisma.website.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        url: normalizeUrl(parsed.data.url),
        isMonitoring: parsed.data.isMonitoring ?? true,
        status: "pending",
      },
    });

    // Kick an immediate check without blocking the response too long
    void runMonitoringCycle();

    return NextResponse.json(website, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error(error);
    return NextResponse.json({ error: "Failed to create website" }, { status: 500 });
  }
}
