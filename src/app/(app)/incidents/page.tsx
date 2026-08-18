"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelativeTime } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

type Incident = {
  id: string;
  title: string;
  severity: string;
  status: string;
  startedAt: string;
  resolvedAt: string | null;
  website: { id: string; name: string; url: string };
};

export default function IncidentsPage() {
  const queryClient = useQueryClient();

  const { data = [], isLoading } = useQuery<Incident[]>({
    queryKey: ["incidents"],
    queryFn: async () => {
      const res = await fetch("/api/incidents");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch("/api/incidents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["incidents"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
          Incidents
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Automatically created when websites become unreachable.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No incidents"
          description="When a monitored site goes down, incidents will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900/80 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3">Incident</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((incident) => (
                <tr
                  key={incident.id}
                  className="border-t border-zinc-800/80 hover:bg-zinc-900/40"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-100">{incident.title}</p>
                    <p className="text-xs text-zinc-500">
                      {incident.website.name}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(incident.severity)}>
                      {incident.severity}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(incident.status)}>
                      {incident.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {formatRelativeTime(incident.startedAt)}
                  </td>
                  <td className="px-4 py-3">
                    {incident.status !== "resolved" ? (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            update.mutate({
                              id: incident.id,
                              status: "investigating",
                            })
                          }
                        >
                          Investigate
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            update.mutate({
                              id: incident.id,
                              status: "resolved",
                            })
                          }
                        >
                          Resolve
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-500">Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
