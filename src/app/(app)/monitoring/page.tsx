"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Radar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Sparkline } from "@/components/charts/charts";
import type { WebsiteWithMetrics } from "@/lib/types";
import {
  formatMs,
  formatRelativeTime,
  formatUptime,
  getHostname,
} from "@/lib/utils";

export default function MonitoringPage() {
  const queryClient = useQueryClient();

  const { data = [], isLoading } = useQuery<WebsiteWithMetrics[]>({
    queryKey: ["websites"],
    queryFn: async () => {
      const res = await fetch("/api/websites");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const runNow = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/monitoring/run", { method: "POST" });
      if (!res.ok) throw new Error("Failed to run checks");
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["websites"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const monitored = data.filter((w) => w.isMonitoring);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Monitoring
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Live probe status. Automatic checks run every 30 seconds.
          </p>
        </div>
        <Button onClick={() => runNow.mutate()} disabled={runNow.isPending}>
          {runNow.isPending ? "Running..." : "Run checks now"}
        </Button>
      </div>

      {!isLoading && monitored.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="Nothing is being monitored"
          description="Enable monitoring on a website to see live probe results here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {monitored.map((site) => (
            <Card key={site.id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-zinc-200">{site.name}</CardTitle>
                  <p className="text-xs text-zinc-500">{getHostname(site.url)}</p>
                </div>
                <Badge tone={statusTone(site.status)}>{site.status}</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-500">Response</span>
                  <span>{formatMs(site.responseTime)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-500">Uptime (24h)</span>
                  <span>{formatUptime(site.uptime)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-500">Last check</span>
                  <span>{formatRelativeTime(site.lastCheckedAt)}</span>
                </div>
                <Sparkline values={site.sparkline} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
