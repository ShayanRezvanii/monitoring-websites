"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ResponseTimeChart,
  ErrorTimelineChart,
} from "@/components/charts/charts";
import { formatMs, formatUptime, formatRelativeTime } from "@/lib/utils";
import { Badge, statusTone } from "@/components/ui/badge";
import { ChartSkeleton } from "@/components/ui/skeleton";

type AnalyticsPayload = {
  uptime: number;
  averageLatency: number | null;
  totalChecks: number;
  failedChecks: number;
  incidents: {
    id: string;
    title: string;
    severity: string;
    status: string;
    startedAt: string;
    websiteName: string;
  }[];
  series: { time: string; responseTime: number; isOnline: boolean }[];
};

export default function AnalyticsPage() {
  const [range, setRange] = useState<1 | 7 | 30>(7);

  const { data, isLoading } = useQuery<AnalyticsPayload>({
    queryKey: ["analytics", range],
    queryFn: async () => {
      const res = await fetch(`/api/analytics?range=${range}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Uptime, latency, and incident trends across your fleet.
          </p>
        </div>
        <div className="flex gap-2">
          {([1, 7, 30] as const).map((days) => (
            <Button
              key={days}
              size="sm"
              variant={range === days ? "primary" : "secondary"}
              onClick={() => setRange(days)}
            >
              {days === 1 ? "24h" : `${days}d`}
            </Button>
          ))}
        </div>
      </div>

      {isLoading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ChartSkeleton
              key={i}
              className="h-28 rounded-xl border border-zinc-800"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat title="Uptime" value={formatUptime(data.uptime)} />
            <Stat
              title="Average latency"
              value={formatMs(data.averageLatency)}
            />
            <Stat title="Total checks" value={String(data.totalChecks)} />
            <Stat title="Failed checks" value={String(data.failedChecks)} />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Latency over time</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponseTimeChart
                  data={data.series.map((s) => ({
                    time: s.time,
                    responseTime: s.responseTime,
                  }))}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Failures</CardTitle>
              </CardHeader>
              <CardContent>
                <ErrorTimelineChart
                  data={data.series
                    .filter((s) => !s.isOnline)
                    .map((s) => ({ time: s.time, count: 1 }))}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Incident history</CardTitle>
            </CardHeader>
            <CardContent>
              {data.incidents.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  No incidents in this range.
                </p>
              ) : (
                <div className="space-y-2">
                  {data.incidents.map((incident) => (
                    <div
                      key={incident.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 px-3 py-2"
                    >
                      <div>
                        <p className="text-sm text-zinc-200">{incident.title}</p>
                        <p className="text-xs text-zinc-500">
                          {incident.websiteName} ·{" "}
                          {formatRelativeTime(incident.startedAt)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Badge tone={statusTone(incident.severity)}>
                          {incident.severity}
                        </Badge>
                        <Badge tone={statusTone(incident.status)}>
                          {incident.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold text-zinc-50">{value}</p>
      </CardContent>
    </Card>
  );
}
