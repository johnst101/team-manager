# Team Manager

Roster, schedule sync, RSVPs, live game stats, and post-game GroupMe summaries
for an adult men's softball team. Next.js (App Router) + TypeScript + Postgres
(Prisma), deployed as a PWA via Docker Compose on a single EC2 instance.

See `AGENTS.md` for working agreements and `docs/architecture.md` for the design.

## Quick start

```sh
pnpm install              # also generates the Prisma client
cp .env.example .env      # local defaults work as-is
docker compose up -d db   # local Postgres
pnpm db:migrate           # apply migrations
pnpm db:seed              # create/update the manager profile (MANAGER_EMAIL / MANAGER_PHONE)
pnpm dev                  # http://localhost:3000 — sign in at /login (email link) or print one:
pnpm auth:link manager@team.local   # break-glass one-time login URL
```

## Verify (same gate CI runs)

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Single test file: `pnpm vitest run server/services/rosterService.test.ts`

## Structure

- `app/` — routes, server components, API route handlers (thin controllers)
- `server/services/` — business logic (framework-free, unit-tested with fakes)
- `server/repositories/` — data access interfaces + Prisma implementations
- `server/integrations/` — ICS feed, GroupMe, SMTP email (implement ports)
- `server/notifications/` — Notifier strategy interface
- `server/jobs/` — in-process scheduler started by `instrumentation.ts`
- `shared/` — domain constants, phone formatting, date display (client + server)
- `prisma/` — schema and migrations
- `docs/` — architecture overview (Mermaid diagrams) and ADRs

## Deploy (EC2)

```sh
cp .env.example .env      # set real secrets; set POSTGRES_PASSWORD
docker compose up -d      # db → migrate (applies migrations) → app
```

App listens on :3000; put it behind the existing reverse proxy for HTTPS.
