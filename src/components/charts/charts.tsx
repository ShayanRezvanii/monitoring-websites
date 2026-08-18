"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from "recharts";
import { format } from "date-fns";

const tooltipStyle = {
  backgroundColor: "#18181b",
  border: "1px solid #27272a",
  borderRadius: 8,
  fontSize: 12,
};

function formatTick(value: string) {
  try {
    return format(new Date(value), "HH:mm");
  } catch {
    return value;
  }
}

export function ResponseTimeChart({
  data,
}: {
  data: { time: string; responseTime: number }[];
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="rt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
          <XAxis
            dataKey="time"
            tickFormatter={formatTick}
            stroke="#71717a"
            fontSize={11}
            minTickGap={40}
          />
          <YAxis stroke="#71717a" fontSize={11} unit="ms" />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(v) => format(new Date(String(v)), "MMM d, HH:mm:ss")}
          />
          <Area
            type="monotone"
            dataKey="responseTime"
            stroke="#34d399"
            fill="url(#rt)"
            strokeWidth={2}
            name="Response time"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function UptimeChart({
  data,
}: {
  data: { date: string; uptime: number }[];
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
          <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
          <YAxis domain={[0, 100]} stroke="#71717a" fontSize={11} unit="%" />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="uptime" fill="#38bdf8" radius={[4, 4, 0, 0]} name="Uptime" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ErrorTimelineChart({
  data,
}: {
  data: { time: string; count?: number }[];
}) {
  const chartData = data.map((d) => ({
    time: d.time,
    errors: d.count ?? 1,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
          <XAxis
            dataKey="time"
            tickFormatter={formatTick}
            stroke="#71717a"
            fontSize={11}
            minTickGap={40}
          />
          <YAxis allowDecimals={false} stroke="#71717a" fontSize={11} />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(v) => format(new Date(String(v)), "MMM d, HH:mm:ss")}
          />
          <Line
            type="monotone"
            dataKey="errors"
            stroke="#f87171"
            strokeWidth={2}
            dot={false}
            name="Errors"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Sparkline({ values }: { values: number[] }) {
  const data = values.map((v, i) => ({ i, v }));
  if (data.length === 0) {
    return <div className="h-8 w-24 rounded bg-zinc-800/50" />;
  }

  return (
    <div className="h-8 w-24">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line
            type="monotone"
            dataKey="v"
            stroke="#34d399"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
