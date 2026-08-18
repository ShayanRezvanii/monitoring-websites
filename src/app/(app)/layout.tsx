import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { QueryProvider } from "@/providers/query-provider";
import { startMonitoringEngine } from "@/lib/monitoring/engine";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  startMonitoringEngine();

  return (
    <QueryProvider>
      <DashboardShell userName={session.name}>{children}</DashboardShell>
    </QueryProvider>
  );
}
