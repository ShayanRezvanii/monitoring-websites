"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ResponseTimeChart,
  UptimeChart,
} from "@/components/charts/charts";
import { ChartSkeleton } from "@/components/ui/skeleton";
import {
  formatMs,
  formatRelativeTime,
  formatUptime,
  getHostname,
} from "@/lib/utils";

type DetailPayload = {
  website: {
    id: string;
    name: string;
    url: string;
    status: string;
    sslValid: boolean | null;
    sslExpiresAt: string | null;
    lastCheckedAt: string | null;
    isMonitoring: boolean;
  };
  uptime: number | null;
  averageResponseTime: number | null;
  lastIncident: {
    id: string;
    title: string;
    status: string;
    startedAt: string;
  } | null;
  responseSeries: { time: string; responseTime: number }[];
  uptimeSeries: { date: string; uptime: number }[];
  recentErrors: {
    id: string;
    createdAt: string;
    statusCode: number | null;
    errorMessage: string | null;
  }[];
};

export function WebsiteDetail({ id }: { id: string }) {
  const { data, isLoading, error } = useQuery<DetailPayload>({
    queryKey: ["website", id],
    queryFn: async () => {
      const res = await fetch(`/api/websites/${id}`);
      if (!res.ok) throw new Error("Failed to load website");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <ChartSkeleton className="h-24 rounded-xl border border-zinc-800" />
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ChartSkeleton key={i} className="h-28 rounded-xl border border-zinc-800" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-red-300">
        Website not found or inaccessible.
      </div>
    );
  }

  const { website } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/websites"
          className="mb-3 inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to websites
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            {website.name}
          </h1>
          <Badge tone={statusTone(website.status)}>{website.status}</Badge>
        </div>
        <a
          href={website.url}
          target="_blank"
          rel="noreferrer"
          className="mt-1 text-sm text-emerald-400 hover:underline"
        >
          {getHostname(website.url)}
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Current uptime" value={formatUptime(data.uptime)} />
        <MetricCard
          title="Average response"
          value={formatMs(data.averageResponseTime)}
        />
        <MetricCard
          title="SSL expiration"
          value={
            website.sslExpiresAt
              ? new Date(website.sslExpiresAt).toLocaleDateString()
              : "N/A"
          }
        />
        <MetricCard
          title="Last incident"
          value={data.lastIncident?.title ?? "None"}
          hint={
            data.lastIncident
              ? formatRelativeTime(data.lastIncident.startedAt)
              : "No open issues"
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>24 hour response</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponseTimeChart data={data.responseSeries} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>7 day uptime</CardTitle>
          </CardHeader>
          <CardContent>
            <UptimeChart data={data.uptimeSeries} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent errors</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentErrors.length === 0 ? (
            <p className="text-sm text-zinc-500">No recent errors.</p>
          ) : (
            <div className="space-y-2">
              {data.recentErrors.map((err) => (
                <div
                  key={err.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="text-zinc-200">
                      {err.errorMessage || `HTTP ${err.statusCode}`}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatRelativeTime(err.createdAt)}
                    </p>
                  </div>
                  <Badge tone="danger">{err.statusCode ?? "ERR"}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({
  title,
  value,
  hint,
}: {
  title: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="truncate text-xl font-semibold text-zinc-50">{value}</p>
        {hint ? <p className="mt-1 text-xs text-zinc-500">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
