# Proposal: foundations-and-seed

## Why

Nothing exists yet. The releases API and UI both need a runnable monorepo, a
releases table, shared runtime conventions (config, logging, errors, health)
and realistic release data in the database. Building this first lets the next
two changes focus on features and start against a populated catalogue.

## What Changes

- Monorepo scaffold: `apps/api` (FastAPI), `apps/web` (React + Tailwind shell),
  `packages/shared` (OpenAPI-generated types), root lint/typecheck/test/build
  scripts, Node 24 pinned (D5).
- API runtime: validated settings, structured JSON logs with `X-Request-Id`,
  global error handler with the shared error shape, CORS allowlist,
  `GET /api/v1/health` with a DB check (NFR-5).
- First migration creating the `releases` table matching the data model in
  `docs/requirements.md` (A1, A2, A3, D2, D3, D4).
- Import script that validates a JSON file and loads it into SQLite,
  rejecting invalid rows with clear errors (FR-10, D1).
- Sample seed data: realistic, fictional releases across Netflix, JioHotstar
  and SonyLIV and all three types, with dates stored as day offsets from the
  import date so the seed always falls inside the 12-month window (A4).
- The web app renders an empty shell only.

## Capabilities

### New Capabilities
- `release-import`: validating and loading release data from a JSON file into
  the catalogue, including the release schema rules.
- `api-runtime`: cross-cutting API behaviour - health check, request IDs,
  structured logging, error response shape, CORS.

### Modified Capabilities
None.

## Agent

No automated agent is introduced. The import script is run by hand by a
developer; it changes only the local SQLite database.

## Out of scope

- Release listing, filtering, sorting, search, pagination and detail
  endpoints (FR-2 to FR-9) - `releases-api` change.
- Release grid and detail screens (FR-1, FR-9 UI) - `releases-ui` change.
- MVP exclusions: accounts, watchlists, notifications, admin CRUD, trailers,
  cast/crew, episodes, regional dates, calendar view, deployment/CI, sports.
- Real platform data: no third-party APIs, scraping, scheduled or live
  sync (D6).

## Impact

- New code: `apps/api`, `apps/web`, `packages/shared`, `seed/`, root tooling.
- New env vars documented in `.env.example` (DB path, CORS origins, log level).
- New dependencies listed with reasons in `design.md`.
