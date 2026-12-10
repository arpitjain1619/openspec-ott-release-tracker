# Design: releases-ui

## Context

`apps/web` has a Vite + React 19 + TypeScript strict + Tailwind v3 shell with
`App` -> `AppShell`, colour tokens in `tailwind.config.ts`, Vitest + Testing
Library, ESLint (strict type-checked, jsx-a11y) and a 250 kB gzip budget
(currently ~70 kB). `@ott/shared` exports types generated from the API's
OpenAPI schema; after `releases-api` it includes the release list, detail and
error shapes. Behaviour is in `specs/release-browsing-ui/spec.md`.

## Goals / Non-Goals

**Goals:**
- URL as the single source of truth for list state.
- Components that are easy to test: containers fetch, presentational
  components only render props and call callbacks.
- Every data view with loading, empty, error and image-fallback states.

**Non-Goals:**
- Client-side caching beyond the browser's; no global state library.
- Server-side rendering.

## Structure and layer breakdown

```
packages/shared/src/
  constants.ts        PLATFORMS, RELEASE_TYPES, GENRES, SORT_OPTIONS, page sizes,
                      typed against the generated unions so drift fails typecheck
apps/web/src/
  app/
    app.container.tsx           router provider
    app-router.tsx              routes: "/" and "/releases/:id", both React.lazy
    app-shell.component.tsx     + "Sample data" note
  data-access/
    api-client.ts               fetch wrapper: base URL, JSON, AbortSignal, ApiError
                                (status + shared ErrorResponse body)
    releases.service.ts         listReleases(query, signal), getRelease(id, signal)
    release.view-model.ts       DTO -> view model (formatted date, platform/type labels)
  features/releases/
    release-list-query.ts       parse/serialize URL params <-> typed query; drops invalid values
    use-release-list-query.hook.ts  read/update query via useSearchParams; resets page
    use-debounced-value.hook.ts     300 ms debounce for search
    use-release-list.hook.ts    AsyncState<ReleaseListViewModel> with abort + retry
    use-release.hook.ts         AsyncState<ReleaseDetailViewModel> incl. not-found
    releases-page.container.tsx       smart: wires query, data hook, children
    release-detail-page.container.tsx smart: id param, data hook, document title
    filter-panel.component.tsx  fieldsets: platform, type, genre; mobile toggle
    search-box.component.tsx    labelled input, local value, debounced onChange
    sort-select.component.tsx
    release-grid.component.tsx  grid + loading placeholders + empty + error states
    release-card.component.tsx
    release-poster.component.tsx  lazy img, 2:3 ratio, fallback on null/error
    pagination.component.tsx
    results-status.component.tsx  count + aria-live region
    release-detail.component.tsx
```

Containers are the only components that call hooks touching data-access;
presentational components are wrapped in `React.memo`. No component calls
`fetch` directly.

## Decisions

**D-a Routing with `react-router`.**
Gives `useSearchParams` for URL state, route params for the detail page and
lazy routes. ~20 kB gzip keeps us far under budget. Alternative: hand-rolled
History API routing - rejected; we'd re-implement link handling, scroll and
param parsing.

**D-b Custom data hooks instead of a query library.**
`useReleaseList` / `useRelease` wrap one request each in `useEffect` with an
`AbortController` cleanup, expose a discriminated union
(`loading | success | empty | error | not-found`) and a `retry` callback.
Alternative: TanStack Query - rejected for the MVP: caching and background
refetch aren't needed for a read-only catalogue that changes only on import.

**D-c URL parsing is tolerant, the API is strict.**
`release-list-query.ts` keeps only known values (checked against
`@ott/shared` constants) and valid integers, so a hand-edited URL never
produces a 400. Serialisation omits defaults (`page=1`, `sort=releaseDate`)
to keep URLs short.

**D-d Search keeps local input state.**
The input updates immediately; the debounced value (300 ms) writes `q` to the
URL. When the URL changes from outside (back button, Clear filters) the input
syncs from it.

**D-e Date formatting in UTC.**
ISO dates are parsed as UTC midnight and formatted with
`Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })`
so no visitor time zone shifts a date by a day (A1).

**D-f API base URL from `VITE_API_BASE_URL`.**
Required at build time, documented in `apps/web/.env.example`
(`http://localhost:8000/api/v1`). The API's CORS allowlist already includes
the dev origin `http://localhost:5173`.

**D-g Focus and announcements.**
After paging, focus moves to the results heading (`tabIndex=-1`). A single
`aria-live="polite"` region announces "N releases found" after each load,
not during loading.

## Responsive behaviour

| Breakpoint | Filters                                   | Grid columns |
|------------|-------------------------------------------|--------------|
| base       | collapsed behind "Filters" toggle         | 2            |
| `sm`       | collapsed behind toggle                   | 3            |
| `md`       | left sidebar, always visible              | 3            |
| `lg`       | sidebar                                   | 4            |
| `xl`       | sidebar                                   | 5            |

Search and sort sit above the grid at every size; on base they stack.

## Dependencies

- `react-router` - routing, URL search params and lazy routes (D-a).
- `axe-core` (dev) - automated accessibility checks in component tests, called
  through a small `src/test/axe.ts` helper (chosen over `vitest-axe`, which
  targets older Vitest versions).
- `@ott/shared` (workspace) - contract types and vocabulary constants.

## Styling notes

All styling via Tailwind utilities and existing tokens; a `placeholder`
token pair is added to the theme for skeleton and poster-fallback colours,
with a contrast test like the existing token tests. The poster ratio
(`aspect-poster`, 2:3), the sidebar grid (`grid-cols-sidebar`) and the prose
width live in the theme, so JSX has no arbitrary values or inline styles.

## Risks / Trade-offs

- [Duplicate requests when typing fast or paging quickly] -> abort the
  previous request on every query change.
- [`@ott/shared` constants drift from the API] -> constants are typed with
  `satisfies` against the generated unions; a mismatch fails typecheck.
- [Port 8000 is taken on some dev machines] -> `VITE_API_BASE_URL` makes the
  API URL configurable without code changes.

## Migration Plan

No backend change. Ship by building `apps/web`; rollback is the previous
build. Requires `releases-api` deployed first.

## Visual theme revision (after first review)

The visitor asked for a look matching a streaming service's home and detail
pages. Decision: restyle the existing grid layout; no logo, wordmark or name
of any real service is used.

- Tokens: `canvas` #141414, `surface` #1f1f1f, `ink` #ffffff, `muted`
  #b3b3b3, `accent` #e50914 (decoration and focus ring only),
  `accent-strong` #b20710 (button backgrounds with white text; red #e50914
  with white text fails AA for small text), `placeholder` #2f2f2f /
  `placeholder-ink` #e5e5e5. Contrast pairs stay covered by the token test.
- Home: borderless poster cards with a hover/focus zoom, red primary buttons,
  dark inputs. Layout, filters, search, sort and paging are unchanged.
- Detail: a hero area with a blurred, dimmed copy of the poster behind the
  poster, title, metadata line and genre pills.
- Seed artwork: fictional titles keep their sample-data label, but every row
  gets a real-looking stock photo (`https://picsum.photos/seed/<slug>/400/600`,
  free Unsplash-licensed images, stable per title). Scraping a streaming site
  or pairing real titles with invented dates was rejected: it breaks D6 and
  would present false release information as real. The image-failed fallback
  remains for runtime failures and is covered by unit tests.
