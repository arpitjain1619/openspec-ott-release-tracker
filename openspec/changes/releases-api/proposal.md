# Proposal: releases-api

## Why

The catalogue is seeded but nothing serves it. The UI needs one endpoint
that lists upcoming releases with filtering, search, sorting and paging, and
one that returns a single release. Building the API before the UI lets the
contract (and the generated `@ott/shared` types) settle first.

## What Changes

- `GET /api/v1/releases`: releases dated today through today + 12 months
  (FR-2), filtered by platform (FR-3), type (FR-4) and genre, match any
  (FR-5), searched by title (FR-6), sorted by release date or title with an
  id tiebreaker (FR-7), and paginated with a default and maximum page size
  (FR-8). Returns the `{ data, meta: { page, pageSize, total } }` envelope.
- `GET /api/v1/releases/{id}`: one release with all fields (FR-9); 404 when
  the id is unknown or outside the window.
- Strict query validation: unknown parameters, unknown sort fields and
  invalid values are 400s with the shared error shape.
- Regenerated `@ott/shared` contract types for the new endpoints.
- A performance check proving p95 < 300 ms at ~5,000 rows (NFR-2).

## Capabilities

### New Capabilities
- `release-catalogue-api`: read-only HTTP access to upcoming releases - the
  list query (window, filters, search, sort, paging) and the detail lookup.

### Modified Capabilities
None. `api-runtime` and `release-import` (from `foundations-and-seed`) are
used as-is.

## Agent

No automated agent is introduced. The endpoints are called by the web app;
they only read the SQLite catalogue and never change it.

## Out of scope

- Release UI (grid, filters, detail page) - `releases-ui` change.
- Any write endpoint; data still enters only via the import script (D1, D6).
- MVP exclusions: accounts, watchlists, notifications, admin CRUD, trailers,
  cast/crew, episodes, regional dates, calendar view, deployment/CI.
- Full-text or fuzzy search; search matches titles only (FR-6).
- Searching descriptions or filtering by date range beyond the fixed window.

## Impact

- New `apps/api/src/ott_api/releases/` router, query service and query
  repository code next to the existing import code.
- No schema migration: the indexes from migration 0001 serve these queries.
- `packages/shared/openapi.json` and `src/api-types.ts` regenerated.
- No new dependencies or environment variables.
- Depends on `foundations-and-seed` being implemented (it is).
