# ADR 0001: Stack and layered architecture

Status: accepted (with owner, at project start)

## Context

Small self-hosted app for one softball team, maintained with AI agents. Owner has
a Docker-based EC2 running other small apps; wants efficient, maintainable,
reliable code without over-engineering. Phone browser is the primary stat-entry
device; players may not all have iPhones.

## Decision

- Next.js (App Router) + TypeScript single deployable; PWA instead of native apps.
- Postgres + Prisma 7 (driver adapter `@prisma/adapter-pg`; CLI config in
  `prisma7.config.ts`). Client generated to `server/generated/prisma` (gitignored).
- Layered: thin route controllers → `server/services/` → `server/repositories/`
  (interfaces + Prisma impls). Services are framework-free and unit-tested with
  in-memory fakes (Vitest).
- Notifications: GroupMe bot API (free, outbound-only) + web push. RSVP via link,
  not chat replies (GroupMe bots cannot read replies).
- Live updates via SSE, not a separate WebSocket server.
- Scheduled jobs in-process (Next.js instrumentation hook), idempotent.
- CI (lint → typecheck → test → build) from day one; CD deferred, manual
  `docker compose up -d` on EC2.

## Consequences

- One process + Postgres to operate; no Redis, workers, or app stores.
- Service/repository split is deliberately lightweight — no interface is added
  until a second implementation or test seam requires it.
- Auth and role enforcement are designed but not yet implemented (milestone 2);
  until then the app must not be exposed publicly with write endpoints.
