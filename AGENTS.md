# Team Manager — Agent Guide

Adult men's softball team manager: roster, schedule sync, RSVPs, live game stat
entry, and post-game GroupMe summaries. Single self-hosted app on the owner's EC2
alongside other small apps — keep resource usage and operational complexity low.

## Stack (decided with owner — do not change without asking)

- **Next.js (App Router) + TypeScript**, one deployable. No separate backend, no native apps.
- **Postgres + Prisma**. All schema changes go through `pnpm prisma migrate dev` — never hand-edit the DB.
- **PWA**: manifest + service worker; installable to phones. Live game updates via **SSE**, not WebSockets.
- **GroupMe bot API** (free, outbound only) for RSVP prompts and post-game summaries.
- **Web push** (`web-push`, VAPID keys) as the second notification channel.
- **Schedule**: poll the league **iCal/ICS feed** on a cron and upsert games; manual entry is the fallback.
- Package manager: **pnpm**.
- **Auth**: manager/email-issued one-time login links (7 days, single-use, SHA-256 hashed at rest) → signed httpOnly session cookie (jose, 30 days). No passwords, no Auth.js. See `docs/adr/0003-login-links.md`.
- **Shared domain constants**: position order, hand options, roles, min position preferences live in `shared/domain.ts` — reuse them in UI and validation, never duplicate lists.

## Commands

```sh
pnpm dev                 # local dev server
pnpm lint                # eslint
pnpm typecheck           # tsc --noEmit
pnpm test                # vitest run
pnpm vitest run <path>   # single test file
pnpm prisma migrate dev  # create/apply migration locally
docker compose up -d db  # local postgres only
docker compose up -d     # app + postgres (EC2 deployment)
```

Run `lint → typecheck → test` before considering work done (CI also enforces this).

## Architecture & code quality (owner requirements)

- **Layered architecture**: route handlers / server actions are thin controllers →
  domain services (`server/services/`) hold business logic → repositories
  (`server/repositories/`) are the only code that touches Prisma. Client components
  contain no business logic; services never import framework request/response types.
- **Patterns where they fit, chosen deliberately**: MVC for request flow; Strategy +
  Factory for notification channels (GroupMe, web push) behind a common `Notifier`
  interface; pipe-and-filter stages for ICS fetch → parse → upsert; game-event
  fan-out (Observer) feeding SSE and post-game summaries. Apply GoF patterns and
  SOLID where they simplify real code — do not force speculative abstractions.
  When a pattern is introduced, a short comment or ADR records why.
- **Dependency inversion in practice**: services depend on interfaces (e.g.
  `Notifier`, `PlayerRepository`), never on Prisma/GroupMe/web-push/ICS libraries
  directly, so integrations are swappable and testable without network calls.
- **Continuous refactoring**: close every feature/milestone with a self-review pass
  for layer violations, SOLID breaches, duplication, and stale docs — then refactor.
  Imperfect-first is acceptable; skipping the review pass is not.

## Conventions

- **Mobile-first**: the live stat-entry screen is used on a phone mid-game. Large tap
  targets, minimal clicks per play, works on a flaky connection.
- **Roles** (`MANAGER`, `CO_MANAGER`, `PLAYER`) are enforced in server code (route
  handlers / server actions), never only hidden in the UI. Managers and co-managers
  can enter stats; players can only view and RSVP.
- **MVP**: auto-suggested from game stats, confirmed by a manager before the
  post-game summary is sent.
- **Integrations** (`server/integrations/groupme.ts`, `push.ts`, `ics.ts`) implement
  the interfaces consumed by services and are never called from client components or
  controllers directly. Scheduled jobs invoke services, not integrations.
- **All outbound sends** (GroupMe, push) must no-op with a logged warning when their
  env vars are unset, so local dev never messages the real team.
- Scheduled jobs (ICS sync, RSVP prompts, post-game summaries) run in-process via the
  Next.js instrumentation hook; make them idempotent (safe to re-run).

## Documentation (owner requirement)

- `docs/` holds the architecture overview with **Mermaid diagrams** (layer diagram;
  game-day sequence: RSVP prompt → live stat entry → summary/MVP) and short ADRs
  for significant decisions (stack, auth, notification design, CD when added).
- Docs and diagrams are updated in the same change as the code they describe.
- Public service/repository interfaces get doc comments describing contracts,
  not restatements of the code.

## Environment

Secrets in `.env` (never committed; see `.env.example`). Required: `DATABASE_URL`,
`AUTH_SECRET`. Optional integrations: `GROUPME_BOT_ID`, `VAPID_PUBLIC_KEY`,
`VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `LEAGUE_ICS_URL`, `TEAM_NAME`,
`LEAGUE_FILTER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`,
`EMAIL_FROM`, `RSVP_PROMPT_DAYS`, `SYNC_INTERVAL_MINUTES`.

## CI/CD

- **CI from day one**: GitHub Actions runs `pnpm lint → pnpm typecheck → pnpm test`
  (plus `pnpm build`) on every push and PR. Keep the workflow minimal; add a Postgres
  service container only when integration tests need it.
- **CD deferred by owner**: deployment is manual `docker compose up -d` on EC2.
  No deploy secrets, SSH keys, or registry publishing in CI without asking.

## Deployment

Docker Compose on the owner's existing Docker-based EC2: `app` + `postgres` services,
HTTPS via the existing reverse proxy. Keep everything in the single compose file;
do not introduce additional infra (Redis, separate workers, managed services)
without asking.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
