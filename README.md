# PulseMonitor

Full-stack website monitoring & operations dashboard built with Next.js App Router, Prisma, SQLite, TanStack Query, Recharts, and Server-Sent Events.

## Features

- Authentication (register / login) with hashed passwords and JWT session cookies
- Dashboard overview with live summary cards and charts
- Website CRUD with enable/disable monitoring
- Website detail pages with 24h/7d analytics
- Monitoring engine (checks every 30 seconds)
- Automatic incident creation on downtime
- Realtime UI updates via SSE
- Notification center + browser Notification API
- Analytics for 24h / 7d / 30d

## Stack

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS
- Prisma ORM + SQLite
- Zod validation
- TanStack Query
- Recharts + Framer Motion + Lucide

## Setup

```bash
npm install
npx prisma migrate dev --name init
npm run dev
```

> On this Windows environment, `dev` / `build` use Webpack (`--webpack`) because native Turbopack SWC bindings are unavailable.

Open [http://localhost:3000](http://localhost:3000), register an account, then add websites to monitor.

## Environment

Copy `.env.example` to `.env`:

```
DATABASE_URL="file:./dev.db"
AUTH_SECRET="change-me-to-a-long-random-string"
NEXT_PUBLIC_APP_NAME="PulseMonitor"
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Generate Prisma client + production build |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:push` | Push schema without migration |

## Architecture

```
Monitoring Engine (30s)
        │
        ▼
   SQLite (Prisma)
        │
        ▼
   SSE /api/monitoring/events
        │
        ▼
  Dashboard UI (TanStack Query)
```
