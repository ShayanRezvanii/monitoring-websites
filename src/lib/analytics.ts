import { db } from "@/lib/prisma";
import type { DashboardStats, WebsiteWithMetrics } from "@/lib/types";

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const prisma = await db();
  const [totalWebsites, onlineWebsites, activeIncidents, avg] = await Promise.all([
    prisma.website.count({ where: { userId } }),
    prisma.website.count({ where: { userId, status: "online" } }),
    prisma.incident.count({
      where: {
        status: { in: ["open", "investigating"] },
        website: { userId },
      },
    }),
    prisma.websiteCheck.aggregate({
      where: {
        isOnline: true,
        responseTime: { not: null },
        website: { userId },
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      _avg: { responseTime: true },
    }),
  ]);

  return {
    totalWebsites,
    onlineWebsites,
    activeIncidents,
    averageResponseTime: avg._avg.responseTime
      ? Math.round(avg._avg.responseTime)
      : null,
  };
}

export async function getWebsitesWithMetrics(
  userId: string
): Promise<WebsiteWithMetrics[]> {
  const prisma = await db();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const websites = await prisma.website.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      checks: {
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: "asc" },
        select: {
          responseTime: true,
          isOnline: true,
          createdAt: true,
        },
      },
    },
  });

  return websites.map((site) => {
    const total = site.checks.length;
    const online = site.checks.filter((c) => c.isOnline).length;
    const uptime = total > 0 ? (online / total) * 100 : null;
    const latest = [...site.checks].reverse().find((c) => c.responseTime != null);
    const sparkline = site.checks
      .slice(-24)
      .map((c) => c.responseTime ?? 0);

    return {
      id: site.id,
      name: site.name,
      url: site.url,
      status: site.status,
      isMonitoring: site.isMonitoring,
      sslValid: site.sslValid,
      sslExpiresAt: site.sslExpiresAt?.toISOString() ?? null,
      lastCheckedAt: site.lastCheckedAt?.toISOString() ?? null,
      createdAt: site.createdAt.toISOString(),
      updatedAt: site.updatedAt.toISOString(),
      responseTime: latest?.responseTime ?? null,
      uptime,
      sparkline,
    };
  });
}

export async function getResponseTimeSeries(userId: string, hours = 24) {
  const prisma = await db();
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  const checks = await prisma.websiteCheck.findMany({
    where: {
      createdAt: { gte: since },
      website: { userId },
      responseTime: { not: null },
    },
    orderBy: { createdAt: "asc" },
    select: {
      responseTime: true,
      createdAt: true,
      isOnline: true,
    },
  });

  return checks.map((c) => ({
    time: c.createdAt.toISOString(),
    responseTime: c.responseTime ?? 0,
    isOnline: c.isOnline,
  }));
}

export async function getUptimeSeries(userId: string, days = 7) {
  const prisma = await db();
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const checks = await prisma.websiteCheck.findMany({
    where: {
      createdAt: { gte: since },
      website: { userId },
    },
    orderBy: { createdAt: "asc" },
    select: { isOnline: true, createdAt: true },
  });

  const buckets = new Map<string, { online: number; total: number }>();
  for (const check of checks) {
    const key = check.createdAt.toISOString().slice(0, 10);
    const bucket = buckets.get(key) ?? { online: 0, total: 0 };
    bucket.total += 1;
    if (check.isOnline) bucket.online += 1;
    buckets.set(key, bucket);
  }

  return Array.from(buckets.entries()).map(([date, bucket]) => ({
    date,
    uptime: bucket.total > 0 ? (bucket.online / bucket.total) * 100 : 0,
  }));
}

export async function getErrorTimeline(userId: string, hours = 24) {
  const prisma = await db();
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  const checks = await prisma.websiteCheck.findMany({
    where: {
      createdAt: { gte: since },
      isOnline: false,
      website: { userId },
    },
    orderBy: { createdAt: "asc" },
    include: {
      website: { select: { name: true } },
    },
  });

  return checks.map((c) => ({
    time: c.createdAt.toISOString(),
    website: c.website.name,
    statusCode: c.statusCode,
    error: c.errorMessage,
  }));
}

export async function getAnalytics(userId: string, rangeDays: 1 | 7 | 30) {
  const prisma = await db();
  const since = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000);

  const [checks, incidents, avg] = await Promise.all([
    prisma.websiteCheck.findMany({
      where: { createdAt: { gte: since }, website: { userId } },
      select: { isOnline: true, responseTime: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.incident.findMany({
      where: { createdAt: { gte: since }, website: { userId } },
      include: { website: { select: { name: true, url: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.websiteCheck.aggregate({
      where: {
        createdAt: { gte: since },
        isOnline: true,
        responseTime: { not: null },
        website: { userId },
      },
      _avg: { responseTime: true },
    }),
  ]);

  const totalChecks = checks.length;
  const failedChecks = checks.filter((c) => !c.isOnline).length;
  const uptime =
    totalChecks > 0 ? ((totalChecks - failedChecks) / totalChecks) * 100 : 100;

  return {
    uptime,
    averageLatency: avg._avg.responseTime
      ? Math.round(avg._avg.responseTime)
      : null,
    totalChecks,
    failedChecks,
    incidents: incidents.map((i) => ({
      id: i.id,
      title: i.title,
      severity: i.severity,
      status: i.status,
      startedAt: i.startedAt.toISOString(),
      resolvedAt: i.resolvedAt?.toISOString() ?? null,
      websiteName: i.website.name,
    })),
    series: checks.map((c) => ({
      time: c.createdAt.toISOString(),
      responseTime: c.responseTime ?? 0,
      isOnline: c.isOnline,
    })),
  };
}
