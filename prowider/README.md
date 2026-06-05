# Prowider — Mini Lead Distribution System

A full-stack lead distribution system built with Next.js + PostgreSQL + Prisma.

## Tech Stack
- **Frontend**: Next.js 14 (App Router) + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Real-time**: Server-Sent Events (SSE)

## Quick Start

### Option A: Docker (recommended)
```bash
git clone <repo> && cd prowider
chmod +x setup.sh && ./setup.sh
npm run dev
```

### Option B: Manual
```bash
npm install
# Set DATABASE_URL in .env
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```

## Pages
- `/` — Home
- `/request-service` — Customer form
- `/dashboard` — Real-time provider dashboard
- `/test-tools` — Webhook simulation & concurrency testing

## Algorithm Design

### Allocation Algorithm (lib/allocation.ts)
1. Mandatory providers assigned first (per service rules)
2. Remaining slots filled from fair pool using persistent round-robin
3. Round-robin index stored in `allocation_states` table — survives restarts
4. Providers at quota are skipped
5. Exactly 3 providers per lead guaranteed

### Concurrency Handling
Uses PostgreSQL `SELECT ... FOR UPDATE` row-level locking on `allocation_states`.
All assignment logic runs inside a single `prisma.$transaction()`. Concurrent
requests serialize at the DB level — no race conditions possible.

### Webhook Idempotency
Every webhook call requires an `idempotencyKey`. The system checks `webhook_events`
table before processing. If the key exists, returns success without re-processing.
Key insertion and quota reset happen in the same atomic transaction.

### Real-Time Updates
Server-Sent Events (SSE) via `/api/events`. In-process pub/sub broadcasts on
every new lead assignment. Dashboard auto-reconnects on disconnect.

## Deployment (Vercel + Neon)
1. Create Neon PostgreSQL database
2. Deploy to Vercel with `DATABASE_URL` env var
3. Build command: `prisma generate && prisma db push && prisma db seed && next build`
