# Proposal

## Why

Visitors cannot keep track of, or group, the releases they care about.
Named lists in the browser let them do both and see how long until each
release arrives, without accounts (D6).

## What Changes

- **New requirement FR-12.** Visitors create up to 5 named lists, and each
  list holds up to 10 releases. Lists can be renamed and deleted (after a
  confirmation). New visitors start with no lists.
- **Save menu.** A save button on cards and the detail page opens a menu:
  - one checkbox per list
  - a "New list" option that creates a list and adds the release to it
  - a release can be in several lists
- **My lists page.** A "My lists (n)" link in the header opens `/my-lists`.
  The page has a tab for each list, and the selected list is kept in the URL
  (`?list=<id>`). The selected list's releases are shown soonest first, each
  with a countdown and a remove button. Releases outside the 12-month window
  stay with the label "No longer listed".
- **Browser-only storage.** Lists are stored in this browser only and stay in
  step across open tabs.
- **API.** `GET /releases` accepts a repeatable `id` parameter (up to 100), so
  a list loads in one request.
- Watchlists come off the MVP out-of-scope list.

Agent: none. This change adds no automated agent, trigger or tool.

## Out of scope

- The rest of the MVP out-of-scope list: accounts, notifications, admin
  CRUD, trailers, cast/crew, episodes, regional dates, calendar view,
  deployment/CI.
- Syncing or sharing lists across devices.
- Reminders.
- Reordering releases or lists, notes, and moving releases between lists
  (remove and re-add instead).

## Capabilities

### New Capabilities

- `watchlist`: named lists, the save menu, limits, browser storage, the
  My lists page and its states (FR-12, NFR-1, NFR-3, NFR-4).

### Modified Capabilities

- `release-catalogue-api`: a new "Filter by id" requirement, and `id` added to
  "Only known parameters" (FR-12, NFR-2).

## Impact

- **API:** changes to the query DTO, the criteria and the repository (an
  `r.id IN (...)` clause), plus router tests and OpenAPI. No migration.
- **Shared types:** regenerated.
- **Web:** a new `features/watchlist/` module, a lazy `/my-lists` route, a
  header link, and a save slot on cards and the detail page.
- **Dependencies:** none new.
- **Docs:** `docs/requirements.md`, README and `openspec/config.yaml`.
