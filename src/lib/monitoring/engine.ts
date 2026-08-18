import { db } from "@/lib/prisma";
import { publishMonitorEvent } from "@/lib/monitoring/events";
import { performWebsiteCheck } from "@/lib/monitoring/checker";
import type { WebsiteStatus } from "@/lib/types";

const globalMonitor = globalThis as unknown as {
  __monitorInterval?: ReturnType<typeof setInterval>;
  __monitorRunning?: boolean;
};

function isServerless() {
  return Boolean(
    process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.LAMBDA_TASK_ROOT
  );
}

export function startMonitoringEngine() {
  if (isServerless()) {
    void runMonitoringCycle();
    return;
  }

  if (globalMonitor.__monitorInterval) return;

  void runMonitoringCycle();
  globalMonitor.__monitorInterval = setInterval(() => {
    void runMonitoringCycle();
  }, 30_000);

  if (typeof globalMonitor.__monitorInterval.unref === "function") {
    globalMonitor.__monitorInterval.unref();
  }
}

export async function runMonitoringCycle() {
  if (globalMonitor.__monitorRunning) return;
  globalMonitor.__monitorRunning = true;

  try {
    const prisma = await db();
    const websites = await prisma.website.findMany({
      where: { isMonitoring: true },
      select: {
        id: true,
        name: true,
        url: true,
        userId: true,
        status: true,
      },
    });

    for (const website of websites) {
      await checkAndPersist(website);
    }

    publishMonitorEvent({
      type: "heartbeat",
      timestamp: new Date().toISOString(),
      message: `Checked ${websites.length} websites`,
    });
  } catch (error) {
    console.error("Monitoring cycle failed", error);
  } finally {
    globalMonitor.__monitorRunning = false;
  }
}

async function checkAndPersist(website: {
  id: string;
  name: string;
  url: string;
  userId: string;
  status: string;
}) {
  const prisma = await db();
  const result = await performWebsiteCheck(website.url);
  const nextStatus: WebsiteStatus = result.isOnline
    ? result.responseTime != null && result.responseTime > 3000
      ? "warning"
      : "online"
    : "offline";

  const check = await prisma.websiteCheck.create({
    data: {
      websiteId: website.id,
      statusCode: result.statusCode,
      responseTime: result.responseTime,
      isOnline: result.isOnline,
      errorMessage: result.errorMessage,
    },
  });

  await prisma.website.update({
    where: { id: website.id },
    data: {
      status: nextStatus,
      lastCheckedAt: check.createdAt,
      sslValid: result.sslValid,
      sslExpiresAt: result.sslExpiresAt,
    },
  });

  publishMonitorEvent({
    type: "check",
    websiteId: website.id,
    status: nextStatus,
    responseTime: result.responseTime,
    statusCode: result.statusCode,
    isOnline: result.isOnline,
    timestamp: check.createdAt.toISOString(),
  });

  if (!result.isOnline) {
    await openIncidentAndNotify(website, result.errorMessage);
  } else if (website.status === "offline") {
    await resolveOpenIncidents(website.id);
  }
}

async function openIncidentAndNotify(
  website: { id: string; name: string; url: string; userId: string },
  errorMessage: string | null
) {
  const prisma = await db();
  const open = await prisma.incident.findFirst({
    where: {
      websiteId: website.id,
      status: { in: ["open", "investigating"] },
    },
  });

  if (open) return;

  const hostname = (() => {
    try {
      return new URL(website.url).hostname;
    } catch {
      return website.name;
    }
  })();

  const title = `${hostname} is unreachable`;
  const incident = await prisma.incident.create({
    data: {
      websiteId: website.id,
      title,
      severity: "high",
      status: "open",
    },
  });

  const notification = await prisma.notification.create({
    data: {
      userId: website.userId,
      title: `${hostname} is offline`,
      message: errorMessage
        ? `${title}. ${errorMessage}`
        : `${title}. Monitoring detected downtime.`,
      type: "error",
    },
  });

  publishMonitorEvent({
    type: "incident",
    websiteId: website.id,
    status: "offline",
    timestamp: incident.startedAt.toISOString(),
    message: title,
  });

  publishMonitorEvent({
    type: "notification",
    websiteId: website.id,
    timestamp: notification.createdAt.toISOString(),
    notification: {
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
    },
  });
}

async function resolveOpenIncidents(websiteId: string) {
  const prisma = await db();
  const now = new Date();
  await prisma.incident.updateMany({
    where: {
      websiteId,
      status: { in: ["open", "investigating"] },
    },
    data: {
      status: "resolved",
      resolvedAt: now,
    },
  });
}
