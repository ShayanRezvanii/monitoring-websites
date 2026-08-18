import tls from "node:tls";
import { URL } from "node:url";
import { normalizeUrl } from "@/lib/utils";

export type CheckResult = {
  isOnline: boolean;
  statusCode: number | null;
  responseTime: number | null;
  errorMessage: string | null;
  sslValid: boolean | null;
  sslExpiresAt: Date | null;
};

export async function performWebsiteCheck(rawUrl: string): Promise<CheckResult> {
  const url = normalizeUrl(rawUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const started = Date.now();

  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent": "PulseMonitor/1.0 (+monitoring)",
        Accept: "*/*",
      },
    });

    const responseTime = Date.now() - started;
    const isOnline = response.status >= 200 && response.status < 400;
    const ssl = await inspectSsl(url);

    return {
      isOnline,
      statusCode: response.status,
      responseTime,
      errorMessage: isOnline ? null : `HTTP ${response.status}`,
      sslValid: ssl.valid,
      sslExpiresAt: ssl.expiresAt,
    };
  } catch (error) {
    const responseTime = Date.now() - started;
    const message =
      error instanceof Error
        ? error.name === "AbortError"
          ? "Request timed out"
          : error.message
        : "Unknown error";

    const ssl = await inspectSsl(url).catch(() => ({
      valid: null as boolean | null,
      expiresAt: null as Date | null,
    }));

    return {
      isOnline: false,
      statusCode: null,
      responseTime,
      errorMessage: message,
      sslValid: ssl.valid,
      sslExpiresAt: ssl.expiresAt,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function inspectSsl(urlString: string): Promise<{
  valid: boolean | null;
  expiresAt: Date | null;
}> {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== "https:") {
      return { valid: null, expiresAt: null };
    }

    return await new Promise((resolve) => {
      const socket = tls.connect(
        {
          host: parsed.hostname,
          port: Number(parsed.port || 443),
          servername: parsed.hostname,
          rejectUnauthorized: false,
          timeout: 8000,
        },
        () => {
          const cert = socket.getPeerCertificate();
          const expiresAt = cert?.valid_to ? new Date(cert.valid_to) : null;
          const valid =
            socket.authorized ||
            (expiresAt ? expiresAt.getTime() > Date.now() : false);
          socket.end();
          resolve({ valid, expiresAt });
        }
      );

      socket.on("error", () => resolve({ valid: false, expiresAt: null }));
      socket.on("timeout", () => {
        socket.destroy();
        resolve({ valid: false, expiresAt: null });
      });
    });
  } catch {
    return { valid: false, expiresAt: null };
  }
}
