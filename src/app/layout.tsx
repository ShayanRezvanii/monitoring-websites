import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "PulseMonitor — Website Monitoring & Operations",
  description:
    "Professional SaaS monitoring dashboard for uptime, latency, SSL, and incidents.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#09090b] font-sans text-zinc-100">
        <Suspense fallback={null}>{children}</Suspense>
      </body>
    </html>
  );
}
