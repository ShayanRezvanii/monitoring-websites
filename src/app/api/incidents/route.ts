import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth";
import { db } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireUser();
    const prisma = await db();
    const incidents = await prisma.incident.findMany({
      where: { website: { userId: user.id } },
      include: {
        website: { select: { id: true, name: true, url: true } },
      },
      orderBy: { startedAt: "desc" },
      take: 100,
    });

    return NextResponse.json(
      incidents.map((i) => ({
        id: i.id,
        title: i.title,
        severity: i.severity,
        status: i.status,
        startedAt: i.startedAt.toISOString(),
        resolvedAt: i.resolvedAt?.toISOString() ?? null,
        website: i.website,
      }))
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    if (typeof body.id !== "string" || typeof body.status !== "string") {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const prisma = await db();
    const incident = await prisma.incident.findFirst({
      where: { id: body.id, website: { userId: user.id } },
    });
    if (!incident) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const updated = await prisma.incident.update({
      where: { id: body.id },
      data: {
        status: body.status,
        resolvedAt: body.status === "resolved" ? new Date() : incident.resolvedAt,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
