# Proposal: releases-ui

## Why

The API serves the catalogue but the browser still shows an empty shell.
Visitors need to browse, filter, search and sort upcoming releases and open
one release, which completes the MVP.

## What Changes

- Release grid on `/`: cards with poster, title, release date, platform, type
  and genres (FR-1), from `GET /api/v1/releases` (FR-2 window applied by the API).
- Filter panel: platform (FR-3), type (FR-4) and genre (FR-5) multi-select,
  debounced title search (FR-6), sort select (FR-7), and pagination (FR-8).
- All filter, search, sort and page state in URL query params (D7), so views
  are shareable and survive reload.
- Detail page at `/releases/:id` with the full description and all fields
  (FR-9), lazy-loaded, with a "back to results" link that keeps the list state.
- Loading, empty, error and image-failed states on every data view (NFR-3);
  WCAG 2.1 AA (NFR-1); mobile-first responsive layout (NFR-4).
- A visible "sample data" note, since the seed is fictional.
- A typed data-access layer using `@ott/shared` contract types.

## Capabilities

### New Capabilities
- `release-browsing-ui`: the visitor-facing screens for listing, filtering,
  searching, sorting, paging and viewing releases.

### Modified Capabilities
None.

## Agent

No automated agent is introduced. The UI runs in the visitor's browser and
only reads from the API.

## Out of scope

- Any API or schema change (`releases-api` owns the endpoints).
- MVP exclusions: accounts, watchlists, notifications, admin CRUD, trailers,
  cast/crew, episodes, regional dates, calendar view, deployment/CI.
- Infinite scroll, offline support, theming/dark-light toggle.
- Hosting or proxying poster images (external URLs only).

## Impact

- New `apps/web/src/features/releases/` feature folder, routing, and a
  data-access layer in `apps/web/src/data-access/`.
- New dependency: a router (see design.md).
- New env var `VITE_API_BASE_URL` in `apps/web/.env.example`; README updated.
- Requires `releases-api` to be implemented first.
