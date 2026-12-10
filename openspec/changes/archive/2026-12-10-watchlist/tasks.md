# Tasks

## 1. API: filter by id

- [x] 1.1 Add `MAX_ID_FILTER = 100`, the repeatable `id` field on `ReleaseListQuery` (positive ints, max 100), `ids` on `ReleaseListRequest` (deduplicated in `to_request()`, `ids=()` in the test fixture), and the `r.id IN (...)` clause in `build_where()`; verify DTO tests (valid list, duplicates, `abc`, `0`, 101 values -> validation error) and repository tests (several ids, unknown id, out-of-window id, id combined with platform, `meta.total`) pass against in-memory SQLite
- [x] 1.2 Extend router tests for `GET /releases?id=..` (200 with only matching rows in date order, 200 with `[]` and total 0, 400 shared error shape naming `id` for invalid and too many values, `id` no longer rejected as unknown, `limit` still rejected); verify `pytest`, `ruff` and `mypy --strict` pass and the 5,000-row performance test stays under 300 ms p95
- [x] 1.3 Regenerate OpenAPI and shared types (`npm run generate:types`) and add `MAX_ID_FILTER` to `packages/shared/src/constants.ts`; verify shared typecheck passes and `openapi.json` lists the `id` parameter

## 2. Watchlist model and store

- [x] 2.1 Add `features/watchlist/watchlist.ts` (types, `MAX_LISTS = 5`, `MAX_ENTRIES_PER_LIST = 10`, `LIST_NAME_MAX_LENGTH = 40`, `ott-watchlists` key, `parseWatchlists`, `validateListName`, and pure `createList`/`renameList`/`deleteList`/`addEntry`/`removeEntry` returning new state or a refusal reason); verify unit tests for parsing (valid, non-JSON, wrong version, invalid entries, duplicate ids and names, over-limit trimming), name validation (blank, 41 chars, case-insensitive duplicate, rename to own name), the list and entry limits, and deleting a list leaving other lists untouched
- [x] 2.2 Add `watchlist-environment.ts` (storage get/set and `storage` event, with try/catch fallback), `createWatchlistStore` (injected `createId`), `WatchlistProvider` and `useWatchlists`; verify tests with a fake environment for persistence, reload restore, another-tab `storage` event updating subscribers, throwing storage still working for the visit, unchanged state not re-rendering, and action results surfaced to callers

## 3. Save menu

- [x] 3.1 Add the presentational `SaveMenu` (disclosure button "Save <title> to a list" with `aria-expanded`, bookmark icon filled when in any list, popover with a "Save to list" fieldset of checkboxes, "(full)" disabled state, "New list" inline form with validation messages in a polite live region) and `SaveMenuContainer`; verify component tests for open/close, focus on open, Escape and outside click returning focus to the button, Tab-out closing, checking and unchecking, the full state, creating a list with the release (including from the no-lists state), name errors, the 5-list message, and no axe violations in both themes
- [x] 3.2 Add the optional `saveSlot` prop to `ReleaseCard` and `ReleaseDetail`, pass `SaveMenuContainer` from the grid and detail containers (card: top-right `relative z-10`; detail: labelled "Save to list"/"Saved to n lists"); verify tests that using the card menu does not navigate, Tab order is card link then save button, saving from a card and the detail page updates the store, the panel stays within 375 px (manual check in 6.1), and existing grid, detail and axe tests still pass (loading, empty, error, image-fallback)

## 4. My lists page

- [x] 4.1 Add `listReleasesByIds` to `releases.service.ts` and `countdown.ts` (`daysUntil`, `countdownLabel`) with `useTodayUtc` in `src/ui`; verify service tests for `id` and `pageSize` encoding with a stubbed fetch, and countdown tests for today, tomorrow, n days and a non-UTC time zone
- [x] 4.2 Add `ListTabs` (tablist with arrow/Home/End keys) and `ListManager` (new list, rename with validation, inline delete confirmation focusing Cancel) driven by `?list=<id>` with fallback to the first list via replace; verify tests for tab keyboard behaviour, URL updates when switching, unknown-id fallback, rename, delete confirm/cancel, selection after delete, and the no-lists state
- [x] 4.3 Add `useListReleases`, `MyListsPageContainer` and the presentational `ListView` (listed rows by date with a countdown and remove button, then "No longer listed" rows with the saved title, stacked below `sm`, grid row from `sm` up), the lazy `/my-lists` route, and the document title "My lists · OTT Release Tracker"; verify tests for loading, empty list (no request), error with "Try again" keeping data, success ordering, no-longer-listed rows, one request per selected list, focus after remove, the routing test, and axe in both themes
- [x] 4.4 Add the "My lists (n)" header link to `AppShell` from `useWatchlists()`, and wrap `App` in `WatchlistProvider`; verify shell tests for the link name, href and live count, the Tab order (skip link, home, My lists, theme), and that the build emits a separate `/my-lists` chunk with the initial bundle under 250 kB gzipped

## 5. Documentation

- [x] 5.1 Add FR-12 to `docs/requirements.md` and remove "watchlists" from its MVP out-of-scope list; update `openspec/config.yaml` (out-of-scope list, API `id` parameter, `/my-lists` route, storage key and limits); add a README section on My lists (named lists, 5 x 10 limits, browser-only storage, clearing after re-seeding) and the `id` query parameter; verify the documents name the same key, limits and parameter as design.md

## 6. Verification

- [x] 6.1 Manual browser check against the seeded API at 375, 768 and 1280 px in both themes: create, rename and delete lists (with confirmation), the 5-list and full-list limits, the save menu from cards and the detail page (keyboard and mouse), the menu staying on screen at 375 px, tab switching with the URL, list order, countdowns, remove, no-lists and empty-list states, a no-longer-listed row, the error state with the API stopped, and a second tab updating; record the results in this file
  - Result (2026-12-10): checked by the project owner in the browser. Found and fixed: "New list" in the save menu closed the menu; My lists had no way back to releases (added "Back to releases", restoring the previous list view).
- [x] 6.2 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm test` and `npm run build` from the root; verify all pass with no new warnings and the initial bundle stays under 250 kB gzipped

## Workflow follow-up

- Sync `specs/watchlist` and `specs/release-catalogue-api` to the main specs and archive the change after review.
