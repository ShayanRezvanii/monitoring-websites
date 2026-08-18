import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

const tones = {
  success: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
  danger: "bg-red-500/15 text-red-400 border-red-500/25",
  warning: "bg-amber-500/15 text-amber-400 border-amber-500/25",
  info: "bg-sky-500/15 text-sky-400 border-sky-500/25",
  muted: "bg-zinc-800 text-zinc-400 border-zinc-700",
} as const;

export function Badge({
  className,
  tone = "muted",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof tones }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

export function statusTone(status: string): keyof typeof tones {
  switch (status) {
    case "online":
    case "resolved":
    case "success":
      return "success";
    case "offline":
    case "error":
    case "critical":
    case "high":
      return "danger";
    case "warning":
    case "investigating":
    case "medium":
      return "warning";
    case "pending":
    case "info":
    case "low":
      return "info";
    default:
      return "muted";
  }
}
