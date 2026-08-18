"use client";

import { useQuery } from "@tanstack/react-query";
import { SummaryCards } from "./summary-cards";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ResponseTimeChart,
  UptimeChart,
  ErrorTimelineChart,
} from "@/components/charts/charts";
import { ChartSkeleton } from "@/components/ui/skeleton";
import type { DashboardStats } from "@/lib/types";
import { format } from "date-fns";

type DashboardPayload = {
  stats: DashboardStats;
  responseSeries: { time: string; responseTime: number }[];
  uptimeSeries: { date: string; uptime: number }[];
  errorTimeline: { time: string; website: string }[];
};

export function DashboardOverview() {
  const { data, isLoading } = useQuery<DashboardPayload>({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Failed to load dashboard");
      return res.json();
    },
    refetchInterval: 60_000,
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ChartSkeleton key={i} className="h-28 rounded-xl border border-zinc-800" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartSkeleton className="rounded-xl border border-zinc-800" />
          <ChartSkeleton className="rounded-xl border border-zinc-800" />
        </div>
      </div>
    );
  }

  const errorBuckets = Object.values(
    data.errorTimeline.reduce<Record<string, { time: string; count: number }>>(
      (acc, item) => {
        const key = format(new Date(item.time), "yyyy-MM-dd HH:mm");
        acc[key] = acc[key] ?? { time: item.time, count: 0 };
        acc[key].count += 1;
        return acc;
      },
      {}
    )
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Live overview of website health, latency, and incidents.
        </p>
      </div>

      <SummaryCards stats={data.stats} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Response time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponseTimeChart data={data.responseSeries} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Website uptime</CardTitle>
          </CardHeader>
          <CardContent>
            <UptimeChart data={data.uptimeSeries} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Error timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ErrorTimelineChart data={errorBuckets} />
        </CardContent>
      </Card>
    </div>
  );
}
