# Design

## Context

See proposal.md (Why) and the two delta specs for behaviour.

Current state:

- **API.** `GET /releases` parses query params with `ReleaseListQuery`
  (Pydantic, `extra="forbid"`). `to_request()` turns them into a frozen
  `ReleaseListRequest`. `build_where()` in `releases_query_repository.py`
  adds one parameterised clause per filter. `ReleaseListRequest` is built in
  `to_request()` and in the `DEFAULT_REQUEST` test fixture.
- **Web data access.** `listReleases(query)` serialises the URL-driven
  `ReleaseQuery`. Card view models carry `id`, `title`, `releaseDate`,
  `platformLabel` and the other display fields.
- **Card links.** `ReleaseCard` makes the whole card clickable with the title
  link's `::after` overlay (`absolute inset-0`). Anything else interactive on
  the card must sit above that overlay.
- **Browser state.** The theme feature set the pattern for browser-only state:
  an injectable environment wrapping `localStorage`, `try`/`catch` fallback,
  `useSyncExternalStore`.

## Goals / Non-Goals

**Goals:**
- One shared store for all lists. Save menus, the header count and the page
  agree immediately, and other tabs follow.
- Each list costs one API request.
- Watchlist code stays in `features/watchlist/`. `features/releases` only
  renders a save slot it is given.

**Non-Goals:**
- Reordering, moving between lists, or undo after deleting.
- Caching release details between visits.

## Decisions

### D1. API: repeatable `id` filter

- **Query model.** `ReleaseListQuery` gains
  `id: Annotated[list[Annotated[int, Field(ge=1)]], Field(max_length=MAX_ID_FILTER)]`,
  defaulting to empty, with `MAX_ID_FILTER: Final = 100` in
  `release_constants.py`. Pydantic already rejects non-integers, `0` and
  more than 100 values with 400 through the global handler.
- **Request.** `ReleaseListRequest` gains `ids: tuple[int, ...]`, de-duplicated
  in `to_request()`. The fixture gets `ids=()`.
- **Repository.** `build_where()` adds `r.id IN (?, ...)` when `ids` is
  non-empty. The primary key serves it, so no index or migration is needed.
  The window clause stays, which is how out-of-window ids drop out.
- **Shared types.** OpenAPI and the shared types are regenerated.
  `packages/shared` gains `MAX_ID_FILTER`.
- *Alternative: `POST /releases/lookup`.* Rejected: it breaks the GET-only,
  read-only API, and 10 ids fit easily in a URL.

### D2. Data model and limits

`features/watchlist/watchlist.ts`:

```ts
interface WatchlistEntry { readonly id: number; readonly title: string }
interface Watchlist { readonly id: string; readonly name: string; readonly entries: readonly WatchlistEntry[] }
interface WatchlistsState { readonly lists: readonly Watchlist[] }
```

Limits and names:

| Constant | Value |
| --- | --- |
| `MAX_LISTS` | 5 |
| `MAX_ENTRIES_PER_LIST` | 10 |
| `LIST_NAME_MAX_LENGTH` | 40 |
| storage key | `ott-watchlists` |

The stored value is JSON: `{ "version": 1, "lists": [...] }`. The version
field leaves room for a future format change.

**List ids** come from `crypto.randomUUID()`, injected as `createId` so tests
are deterministic. Random ids avoid clashes when two tabs create lists at the
same moment.

**Pure helpers**, each with unit tests:
- `parseWatchlists(raw)`: drops invalid lists and entries, duplicate list
  ids, case-insensitive duplicate names, and anything beyond the limits.
  Unparseable input becomes an empty state.
- `validateListName(name, lists, exceptId?)`: returns
  `'ok' | 'empty' | 'too-long' | 'duplicate'`.
- `addEntry`, `removeEntry`, `createList`, `renameList`, `deleteList`: each
  returns a new state, or a refusal reason such as `'list-full'` or
  `'too-many-lists'`.

### D3. Store, provider and hook

`createWatchlistStore(environment, createId)` keeps a frozen snapshot and
exposes:

- `subscribe`
- `getSnapshot`
- `dispatch(action)`: returns `{ ok: true } | { ok: false, reason }`

It writes through `WatchlistEnvironment`, which wraps `localStorage` get/set
and the `storage` event and mirrors `theme-environment.ts`.

- **Other tabs.** The `storage` event re-reads and re-parses the stored
  value.
- **Storage failures.** A failed write keeps the in-memory state for the
  visit.
- **Provider.** `WatchlistProvider` (context) holds one store. `App` creates
  the browser store once, and tests inject a fake environment.

`useWatchlists()` returns the lists plus `listsContaining(releaseId)` and
typed actions. Each action returns its result so the UI can show the right
message.

- *Alternative: props passed down from `App`.* Rejected: save menus sit inside
  cards and the detail page, too deep for props.
- *Alternative: a state library.* Rejected: no new dependencies.

### D4. Save menu

`SaveMenu` (presentational) takes:

```
{ releaseTitle, lists: { id, name, isChecked, isFull }[], canCreate,
  isOpen, onOpenChange, onToggle(listId, checked), onCreate(name) }
```

**Disclosure button.** It has the accessible name `Save <title> to a list`,
with `aria-expanded` and `aria-controls`. It shows an inline SVG bookmark,
filled when the release is in any list. The shape change keeps the state
from relying on colour alone, and `currentColor` means no hex values.

**Popover panel.** A popover panel (not a modal) holds:
- a `fieldset` with the legend "Save to list" and one checkbox per list, where
  a full list is disabled and labelled `<name> (full)`
- a "New list" button that reveals a name field with Create and Cancel, plus
  validation messages in a polite live region

The panel is positioned absolutely below the button and stays inside the
viewport at 375 px (it is right-aligned on cards).

**Focus and closing.**
- Opening the menu moves focus to the first checkbox, or to "New list" when
  there are no lists.
- Escape, or a click outside, closes it and returns focus to the button.
- Tabbing out of the panel closes it.

**Placement.**
- *Cards:* the button sits top-right over the poster, with `relative z-10`
  above the card link's `::after` overlay. Clicks do not navigate.
- *Detail:* a labelled variant reads "Save to list" or "Saved to n lists".

`SaveMenuContainer` connects `useWatchlists()` to `SaveMenu`. `ReleaseCard`
and `ReleaseDetail` gain an optional `saveSlot` prop (`ReactNode`), so the
releases feature never imports watchlist internals.

- *Alternative: a native `<dialog>`.* Rejected: a modal is heavier than a
  checklist needs, and jsdom support for `showModal` is limited, so it would
  be hard to test.
- *Alternative: a one-tap default list.* Rejected by the visitor's choice.

### D5. My lists page

**Route and URL.** A lazy `/my-lists` route goes in `app-router.tsx`, with
its own chunk. `?list=<id>` holds the selected list, read and written
through `useSearchParams`. A missing or unknown id falls back to the first
list, and the URL is replaced (not pushed) with that id.

**Tabs.** `role="tablist"` holds one `role="tab"` per list. Arrow keys
move between tabs, and Home and End jump to the first and last. The panel is
`role="tabpanel"`, labelled by its tab, with an `h2` holding the list name.
Next to the tabs are a "New list" button and, for the selected list,
"Rename" and "Delete". Rename shows an inline name field using
`validateListName`.

**Delete confirmation.** An inline confirmation row reads:

> Delete <name> and its saved releases? [Delete] [Cancel]

Focus moves to Cancel. After deleting, the first remaining list is selected,
or the page shows its no-lists state.

**Data.**
- `listReleasesByIds(ids, signal)` in `releases.service.ts` sends `id=..`
  for each id and `pageSize=ids.length`, with the default date sort.
- `useListReleases(entries)` returns an `AsyncState`. It goes straight to
  `empty` without a request when there are no entries, aborts on change, and
  retries through a counter (the `useReleaseList` pattern).

**Rows.** API releases come first, already in date order. Then saved
entries the API did not return, marked `isListed: false` and showing their
saved title.

**Layout.** Below `sm`, each row is a stacked card. From `sm` up, it is a grid
row.

**Focus after removing.** Focus moves to the next row's remove button, or to
the panel `h2` (`tabIndex={-1}`).

### D6. Countdown and clock

`daysUntil(releaseDate, today)` and `countdownLabel(days)` are pure:

| Days | Label |
| --- | --- |
| 0 | "today" |
| 1 | "tomorrow" |
| n | "in n days" |

Both dates are compared in UTC. `today` comes from `useTodayUtc()` in
`src/ui/`, which reads `new Date()` once per mount. Tests pass `today`
directly to the view and never read the real clock.

### D7. Header link

`AppShell` gains `listCount: number` and renders `<Link to="/my-lists">My
lists (n)</Link>` before the theme switcher. `App` reads it from
`useWatchlists()`.

### Layers

| Layer | API | Web |
| --- | --- | --- |
| Router / Container | `releases_router` (unchanged) | `App`, `MyListsPageContainer`, `SaveMenuContainer` |
| Service / Hook | `releases_query_service` (unchanged) | `useWatchlists`, `useListReleases`, `listReleasesByIds` |
| Repository / Store | `build_where` (`id` clause) | `watchlist-store` with `WatchlistEnvironment` |
| Presentational | n/a | `SaveMenu`, `ListTabs`, `ListManager`, `ListView`, `AppShell` link |

### Seed date handling

Unchanged. Seed rows use relative dates. Re-seeding can renumber ids, so
saved entries may show as "No longer listed". This is acceptable for sample
data, and the README says so.

## Risks / Trade-offs

- [Popover focus handling is easy to get wrong] → it is covered by
  keyboard-only tests (open, check, Escape, focus return, Tab-out closes)
  and the manual check.
- [Concurrent edits in two tabs: the last write wins] → acceptable for a
  single-visitor browser feature. Each tab re-reads the stored state on the
  `storage` event, so both converge.
- [Re-seeding renumbers ids] → listed ids show the API's current title.
  The README documents clearing lists after re-seeding.
- [The card menu overlaps neighbouring cards] → the panel has a higher
  z-index and closes on outside click. The 375 px check confirms it stays
  in the viewport.

## Migration Plan

- **Deploy:** deploy the API and web together. The API change is additive.
- **Rollback:** revert. Older builds ignore the `ott-watchlists` key.

## Open Questions

None.
