# Tasks

## 1. Foundations for the feature

- [x] 1.1 Add `react-router` and `axe-core` with reasons already in design.md; add `VITE_API_BASE_URL` to a new `apps/web/.env.example` and a typed `import.meta.env` declaration; verify `npm install` succeeds and typecheck passes
- [x] 1.2 Add `packages/shared/src/constants.ts` (platforms, types, genres, sort options, default/max page size) typed with `satisfies` against generated unions; verify shared typecheck passes and fails when a value is deliberately misspelled
- [x] 1.3 Add a `placeholder` colour token pair to the Tailwind theme; verify the design-token contrast test covers it and passes AA

## 2. Data access

- [x] 2.1 Implement `api-client.ts` (base URL, JSON, AbortSignal, `ApiError` carrying status and the shared error body); verify unit tests with a stubbed `fetch` for success, 404, 400 with error body, network failure and abort
- [x] 2.2 Implement `releases.service.ts` and `release.view-model.ts` (query -> URLSearchParams with repeated params, DTO -> view model, UTC date formatting, platform/type labels); verify unit tests for parameter encoding, defaults omitted, "14 Mar 2027" formatting in a non-UTC time zone, and label mapping

## 3. URL state and hooks

- [x] 3.1 Implement `release-list-query.ts` (parse tolerant, serialize minimal); verify unit tests: valid round-trip, invalid platform/page/sort dropped, defaults omitted
- [x] 3.2 Implement `use-release-list-query.hook.ts` and `use-debounced-value.hook.ts`; verify hook tests: changing a filter resets page, debounced value updates once after 300 ms with fake timers
- [x] 3.3 Implement `use-release-list.hook.ts` and `use-release.hook.ts` (AsyncState union, abort on change/unmount, retry); verify hook tests for loading, success, empty, error, not-found, retry, and that the previous request is aborted

## 4. Release list screen

- [x] 4.1 Implement `release-poster.component.tsx`; verify tests: lazy, `no-referrer`, alt text, fallback for null URL and on image error at the same aspect ratio; axe check passes
- [x] 4.2 Implement `release-card.component.tsx` and `release-grid.component.tsx` (loading placeholders with `aria-busy`, empty state with Clear filters, error with Try again); verify tests for all four states, card link target, axe check, and keyboard reachability of every card link; contrast covered by tokens
- [x] 4.3 Implement `filter-panel.component.tsx`, `search-box.component.tsx`, `sort-select.component.tsx` (fieldsets with legends, mobile toggle with `aria-expanded`, responsive classes per the design table); verify tests: callbacks fire with the right values, toggle hides/shows the panel, search input stays in sync with an external value, axe check, keyboard operation of every control
- [x] 4.4 Implement `pagination.component.tsx` and `results-status.component.tsx`; verify tests: "Page 2 of 4", disabled ends, live region text "N releases found" only after loading, axe check, keyboard operation
- [x] 4.5 Implement `releases-page.container.tsx` wiring URL state, debounced search, data hook and focus-to-heading on page change; verify container tests with a mocked service: filter change updates URL and request, reload from a URL restores controls, invalid URL params ignored, loading/empty/error states shown, debounced search sends one request

## 5. Detail screen and routing

- [x] 5.1 Implement `release-detail.component.tsx` and `release-detail-page.container.tsx` (document title, Back to results keeping query, not-found for 404 and non-numeric id without a request); verify tests for loading, success, error with retry, not-found, poster fallback, axe check and keyboard reachability of the back link
- [x] 5.2 Add `app-router.tsx` with lazy routes for `/` and `/releases/:id`, update `App` and add the "Sample data" note to `AppShell`; verify routing tests (card click opens detail, back link restores list query) and that the build emits separate chunks under the 250 kB budget

## 6. Docs and end-to-end check

- [x] 6.1 Update README (web env var, how to point the UI at a non-default API port, screens overview); verify a fresh setup following it shows releases in the browser
- [x] 6.2 Manual check against the seeded API in a browser at 375 px, 768 px and 1280 px: filters, search, sort, paging, detail, broken-poster fallback, keyboard-only pass with visible focus; record results in the change notes

## 7. Final checks

- [x] 7.1 Run lint, format check, typecheck, tests and build across all workspaces from the root; verify all pass with no warnings and the bundle stays under 250 kB

## 8. Theme revision (after review)

- [x] 8.1 Replace colour tokens with the streaming-style palette from design.md and add `accent-strong`; verify the token contrast tests cover ink/canvas, muted/canvas, ink/surface, ink/accent-strong, placeholder pair, and accent focus ring at 3:1
- [x] 8.2 Restyle shell, buttons (primary/secondary), cards (hover/focus zoom), filter panel, search and sort; verify all existing component tests and axe checks still pass and filters/search behave unchanged
- [x] 8.3 Restyle the detail page with a hero area (blurred poster backdrop); verify detail tests, axe check and keyboard reachability still pass
- [x] 8.4 Give every seed release a stable stock poster URL and update the seed test to require an https poster on every row; verify re-import loads 72 releases with 0 rejected
- [x] 8.5 Re-run lint, format, typecheck, tests and build from the root; verify all pass and the bundle stays under 250 kB

## Review notes

- 2026-12-09: Visitor tested the running app in a browser against the seeded
  API (port 8010) after the theme revision and reported it "working fine":
  listing, filters, search, sort, paging, detail page and back navigation.
  The first review requested the streaming-style theme and real-looking
  artwork captured in group 8.
