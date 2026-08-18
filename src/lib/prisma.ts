import { PrismaClient } from "@prisma/client";
import { ensureSchema } from "./ensure-schema";

function isServerless() {
  return Boolean(
    process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.LAMBDA_TASK_ROOT
  );
}

function resolveDatabaseUrl() {
  const configured = process.env.DATABASE_URL || "file:./dev.db";
  if (isServerless() && configured.startsWith("file:")) {
    return "file:/tmp/pulsemonitor.db";
  }
  return configured;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    datasources: {
      db: { url: resolveDatabaseUrl() },
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function db() {
  await ensureSchema(prisma);
  return prisma;
}
