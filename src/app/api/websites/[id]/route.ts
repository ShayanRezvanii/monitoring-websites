import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { websiteUpdateSchema } from "@/lib/validations";
import { normalizeUrl } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };

async function getOwnedWebsite(userId: string, id: string) {
  const prisma = await db();
  return prisma.website.findFirst({
    where: { id, userId },
  });
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const website = await getOwnedWebsite(user.id, id);
    if (!website) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const prisma = await db();
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [checks24h, checks7d, lastIncident, recentErrors] = await Promise.all([
      prisma.websiteCheck.findMany({
        where: { websiteId: id, createdAt: { gte: since24h } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.websiteCheck.findMany({
        where: { websiteId: id, createdAt: { gte: since7d } },
        orderBy: { createdAt: "asc" },
        select: { isOnline: true, createdAt: true },
      }),
      prisma.incident.findFirst({
        where: { websiteId: id },
        orderBy: { startedAt: "desc" },
      }),
      prisma.websiteCheck.findMany({
        where: { websiteId: id, isOnline: false },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    const online = checks24h.filter((c) => c.isOnline).length;
    const uptime =
      checks24h.length > 0 ? (online / checks24h.length) * 100 : null;
    const timed = checks24h.filter((c) => c.responseTime != null);
    const averageResponseTime =
      timed.length > 0
        ? Math.round(
            timed.reduce((sum, c) => sum + (c.responseTime ?? 0), 0) /
              timed.length
          )
        : null;

    const buckets = new Map<string, { online: number; total: number }>();
    for (const check of checks7d) {
      const key = check.createdAt.toISOString().slice(0, 10);
      const bucket = buckets.get(key) ?? { online: 0, total: 0 };
      bucket.total += 1;
      if (check.isOnline) bucket.online += 1;
      buckets.set(key, bucket);
    }

    return NextResponse.json({
      website: {
        ...website,
        sslExpiresAt: website.sslExpiresAt?.toISOString() ?? null,
        lastCheckedAt: website.lastCheckedAt?.toISOString() ?? null,
        createdAt: website.createdAt.toISOString(),
        updatedAt: website.updatedAt.toISOString(),
      },
      uptime,
      averageResponseTime,
      lastIncident: lastIncident
        ? {
            id: lastIncident.id,
            title: lastIncident.title,
            status: lastIncident.status,
            startedAt: lastIncident.startedAt.toISOString(),
          }
        : null,
      responseSeries: checks24h
        .filter((c) => c.responseTime != null)
        .map((c) => ({
          time: c.createdAt.toISOString(),
          responseTime: c.responseTime ?? 0,
        })),
      uptimeSeries: Array.from(buckets.entries()).map(([date, bucket]) => ({
        date,
        uptime: bucket.total > 0 ? (bucket.online / bucket.total) * 100 : 0,
      })),
      recentErrors: recentErrors.map((e) => ({
        id: e.id,
        createdAt: e.createdAt.toISOString(),
        statusCode: e.statusCode,
        errorMessage: e.errorMessage,
      })),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const website = await getOwnedWebsite(user.id, id);
    if (!website) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = websiteUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const prisma = await db();
    const updated = await prisma.website.update({
      where: { id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.url ? { url: normalizeUrl(parsed.data.url) } : {}),
        ...(typeof parsed.data.isMonitoring === "boolean"
          ? {
              isMonitoring: parsed.data.isMonitoring,
              status: parsed.data.isMonitoring ? website.status : "paused",
            }
          : {}),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const website = await getOwnedWebsite(user.id, id);
    if (!website) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const prisma = await db();
    await prisma.website.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
