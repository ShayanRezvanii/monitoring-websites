"use client";

import { motion } from "framer-motion";
import { Activity, AlertTriangle, Globe2, Timer } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMs } from "@/lib/utils";
import type { DashboardStats } from "@/lib/types";

const items = [
  {
    key: "totalWebsites" as const,
    title: "Total Websites",
    icon: Globe2,
    format: (s: DashboardStats) => String(s.totalWebsites),
    hint: (s: DashboardStats) => `${s.totalWebsites} monitored websites`,
  },
  {
    key: "onlineWebsites" as const,
    title: "Online Websites",
    icon: Activity,
    format: (s: DashboardStats) => String(s.onlineWebsites),
    hint: (s: DashboardStats) => `${s.onlineWebsites} healthy`,
  },
  {
    key: "activeIncidents" as const,
    title: "Active Incidents",
    icon: AlertTriangle,
    format: (s: DashboardStats) => String(s.activeIncidents),
    hint: (s: DashboardStats) =>
      s.activeIncidents === 0
        ? "No problems detected"
        : `${s.activeIncidents} problems detected`,
  },
  {
    key: "averageResponseTime" as const,
    title: "Average Response Time",
    icon: Timer,
    format: (s: DashboardStats) => formatMs(s.averageResponseTime),
    hint: () => "Last 24 hours",
  },
];

export function SummaryCards({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle>{item.title}</CardTitle>
                <Icon className="h-4 w-4 text-zinc-500" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tracking-tight text-zinc-50">
                  {item.format(stats)}
                </p>
                <p className="mt-1 text-xs text-zinc-500">{item.hint(stats)}</p>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
