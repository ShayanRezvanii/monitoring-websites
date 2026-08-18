"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Globe2, MoreHorizontal, Pause, Play, Plus, Trash2 } from "lucide-react";
import type { WebsiteWithMetrics } from "@/lib/types";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Sparkline } from "@/components/charts/charts";
import {
  formatMs,
  formatRelativeTime,
  formatUptime,
  getHostname,
} from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export function WebsitesManager() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data = [], isLoading } = useQuery<WebsiteWithMetrics[]>({
    queryKey: ["websites"],
    queryFn: async () => {
      const res = await fetch("/api/websites", { credentials: "include" });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || "Failed to load websites");
      }
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/websites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url }),
        credentials: "include",
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Failed to create website");
      return payload;
    },
    onSuccess: () => {
      setName("");
      setUrl("");
      setShowForm(false);
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ["websites"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      ...body
    }: {
      id: string;
      isMonitoring?: boolean;
      name?: string;
      url?: string;
    }) => {
      const res = await fetch(`/api/websites/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "include",
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Failed to update");
      return payload;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["websites"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/websites/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const payload = await res.json();
        throw new Error(payload.error || "Failed to delete");
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["websites"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Websites
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Add, edit, and control monitoring for your endpoints.
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          Add website
        </Button>
      </div>

      {showForm ? (
        <Card className="p-5">
          <form
            className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
          >
            <Input
              placeholder="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </form>
          {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}
        </Card>
      ) : null}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <EmptyState
          icon={Globe2}
          title="No websites yet"
          description="Add your first website to start monitoring uptime, latency, and SSL."
          actionLabel="Add website"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <>
          <div className="grid gap-3 lg:hidden">
            {data.map((site) => (
              <WebsiteMobileCard
                key={site.id}
                site={site}
                onToggle={() =>
                  updateMutation.mutate({
                    id: site.id,
                    isMonitoring: !site.isMonitoring,
                  })
                }
                onDelete={() => {
                  if (confirm(`Delete ${site.name}?`)) {
                    deleteMutation.mutate(site.id);
                  }
                }}
              />
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-zinc-800 lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900/80 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Website</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Response</th>
                  <th className="px-4 py-3 font-medium">Uptime</th>
                  <th className="px-4 py-3 font-medium">SSL</th>
                  <th className="px-4 py-3 font-medium">24h</th>
                  <th className="px-4 py-3 font-medium">Last check</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((site) => (
                  <tr
                    key={site.id}
                    className="border-t border-zinc-800/80 hover:bg-zinc-900/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/websites/${site.id}`}
                        className="font-medium text-zinc-100 hover:text-emerald-400"
                      >
                        {site.name}
                      </Link>
                      <p className="text-xs text-zinc-500">
                        {getHostname(site.url)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(site.status)}>
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            site.status === "online"
                              ? "bg-emerald-400"
                              : site.status === "offline"
                                ? "bg-red-400"
                                : "bg-amber-400"
                          }`}
                        />
                        {site.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {formatMs(site.responseTime)}
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {formatUptime(site.uptime)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          site.sslValid == null
                            ? "muted"
                            : site.sslValid
                              ? "success"
                              : "danger"
                        }
                      >
                        {site.sslValid == null
                          ? "N/A"
                          : site.sslValid
                            ? "Valid"
                            : "Invalid"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Sparkline values={site.sparkline} />
                    </td>
                    <td className="px-4 py-3 text-zinc-400">
                      {formatRelativeTime(site.lastCheckedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          title={
                            site.isMonitoring
                              ? "Pause monitoring"
                              : "Resume monitoring"
                          }
                          onClick={() =>
                            updateMutation.mutate({
                              id: site.id,
                              isMonitoring: !site.isMonitoring,
                            })
                          }
                        >
                          {site.isMonitoring ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                        <Link href={`/websites/${site.id}`}>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Delete ${site.name}?`)) {
                              deleteMutation.mutate(site.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-400" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function WebsiteMobileCard({
  site,
  onToggle,
  onDelete,
}: {
  site: WebsiteWithMetrics;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link
            href={`/websites/${site.id}`}
            className="font-medium text-zinc-100"
          >
            {site.status === "online" ? "🟢 " : site.status === "offline" ? "🔴 " : "🟡 "}
            {getHostname(site.url)}
          </Link>
          <p className="mt-1 text-xs text-zinc-500">{site.name}</p>
        </div>
        <Badge tone={statusTone(site.status)}>{site.status}</Badge>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-zinc-500">Response</p>
          <p>{formatMs(site.responseTime)}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Uptime</p>
          <p>{formatUptime(site.uptime)}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">SSL</p>
          <p>
            {site.sslValid == null
              ? "N/A"
              : site.sslValid
                ? "Valid"
                : "Invalid"}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Last check</p>
          <p>{formatRelativeTime(site.lastCheckedAt)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <Sparkline values={site.sparkline} />
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={onToggle}>
            {site.isMonitoring ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete}>
            <Trash2 className="h-4 w-4 text-red-400" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
