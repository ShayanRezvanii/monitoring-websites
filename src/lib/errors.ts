export function publicErrorMessage(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : String(error);

  if (/AUTH_SECRET/i.test(message)) {
    return "AUTH_SECRET is not set. Add it in Netlify Site settings → Environment variables.";
  }

  if (
    /readonly|read-only|SQLITE_READONLY|unable to open|no such table|database is locked|EACCES|EROFS/i.test(
      message
    )
  ) {
    return "Database is not writable on this host. Set DATABASE_URL=file:/tmp/pulsemonitor.db in Netlify, then redeploy.";
  }

  if (/prisma|engine|query engine/i.test(message)) {
    return "Database engine failed to start. Redeploy so Prisma can generate Linux binaries.";
  }

  return fallback;
}
