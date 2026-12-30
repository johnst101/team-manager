# ADR 0004: Player profile model and self-service

Status: accepted

## Context

Owner feedback on the initial roster slice: position preferences are a ranked
list (at least 2, up to all 10) picked from a fixed set in a fixed order; phone is
required; email optional; add jersey number (optional, duplicates blocked, first
come first served), bats/throws; managers and co-managers are roster rows with
the same fields; players may edit their own info/preferences; managers can invite
new players to fill in their own info.

## Decision

- Fixed domains in `shared/domain.ts` (used by both server validation and UI):
  `POSITIONS = [P, C, 1B, 2B, SS, 3B, LF, LCF, RCF, RF]` order; `BATTING_SIDES`
  `R/L/S`; `THROWING_HANDS` `R/L`; roles; `MIN_POSITION_PREFERENCES = 2`.
- `Player` fields: `phone` (required), `email?` (unique), `jerseyNumber?`
  (unique, 0–99; DB unique constraint, service maps Prisma P2002 to 409
  `ConflictError`), `bats?`/`throws?` (Prisma enums), `positions String[]`
  (ranked, order preserved; validated in `RosterService` — this is why we did not
  use a Postgres enum: Prisma enum identifiers can't be `1B`/`2B`/`3B`).
- `RosterService` owns all validation: `addPlayer` requires 2–10 unique valid
  positions; `invitePlayer` creates an incomplete row (name + phone, no
  positions) for manager invitations; `updatePlayer` allows role/active changes
  for managers; `updateOwnProfile` ignores role/active.
- `PATCH /api/me` is the self-service endpoint and also refreshes the session
  cookie name after a name change. Manager edit UI lives at `/roster/[id]/edit`.
- `shared/domain.ts` is the single source of truth for labels/ordering so UI and
  server can't drift.

## Consequences

- The database does not enforce the 2–10 position rule or valid position values
  (app layer does); all writes go through `RosterService`/repositories.
- Invited players with `positions = []` are intentionally incomplete until they
  save their profile; UI flags incomplete profiles and `/me` asks them to finish.
- Duplicate jersey numbers are rejected transactionally by the unique index
  (first come, first served), with a clear 409 message.
