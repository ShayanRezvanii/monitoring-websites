export type WebsiteStatus = "online" | "offline" | "warning" | "pending" | "paused";

export type MonitorEvent = {
  type: "check" | "incident" | "notification" | "heartbeat";
  websiteId?: string;
  status?: WebsiteStatus;
  responseTime?: number | null;
  statusCode?: number | null;
  isOnline?: boolean;
  timestamp: string;
  message?: string;
  notification?: {
    id: string;
    title: string;
    message: string;
    type: string;
  };
};

export type DashboardStats = {
  totalWebsites: number;
  onlineWebsites: number;
  activeIncidents: number;
  averageResponseTime: number | null;
};

export type WebsiteWithMetrics = {
  id: string;
  name: string;
  url: string;
  status: string;
  isMonitoring: boolean;
  sslValid: boolean | null;
  sslExpiresAt: string | null;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
  responseTime: number | null;
  uptime: number | null;
  sparkline: number[];
};
