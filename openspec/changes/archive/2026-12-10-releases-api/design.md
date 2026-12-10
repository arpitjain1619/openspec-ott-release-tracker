# Design: releases-api

## Context

`foundations-and-seed` provides the FastAPI app factory, the shared error
handler (validation errors become 400, `NotFoundError` becomes 404), request
IDs, the `releases` and `release_genres` tables with indexes, an injectable
`Clock`, and the release vocabularies in `releases/release_constants.py`.
Behaviour is defined in `specs/release-catalogue-api/spec.md`.

## Goals / Non-Goals

**Goals:**
- A list query whose SQL is built only from whitelisted fragments and bound
  parameters.
- A response contract that `@ott/shared` can generate types from.
- Proven p95 < 300 ms at 5,000 rows.

**Non-Goals:**
- Caching, ETags or cursor pagination.
- Changing the import code or the schema.

## Layer breakdown

```
releases/
  releases_router.py            HTTP only: parse query DTO, call service, map to response DTOs
    -> releases_query_service.py   window from Clock, criteria building, NotFoundError
      -> releases_query_repository.py   the only SQL; returns Release entities
  release_query_dto.py          ReleaseListQuery (extra="forbid", aliases pageSize)
  release_response_dto.py       ReleaseSummaryResponse, ReleaseDetailResponse,
                                ReleaseListResponse
  release_entity.py             + Release (stored, with id) next to NewRelease
  release_criteria.py           ReleaseCriteria, SortOption (service <-> repository contract)
common/
  pagination.py                 DEFAULT_PAGE_SIZE=20, MAX_PAGE_SIZE=100, PageMeta DTO
  dependencies.py               + get_clock (overridden in tests)
```

The router never imports the repository; the service never sees `Request`
or SQL. The import modules are untouched.

## Decisions

**D-a Query parameters as one Pydantic model.**
`Annotated[ReleaseListQuery, Query()]` with `extra="forbid"` gives
whitelisting, unknown-parameter rejection, `Literal` validation of
platform/type/genre/sort and range checks in one place. Validation failures
flow through the existing handler as 400. Alternative: individual `Query()`
parameters - rejected because FastAPI silently ignores unknown parameters.

**D-b Sort is a closed mapping, never interpolated input.**
`SortOption` (`releaseDate`, `-releaseDate`, `title`, `-title`) maps to fixed
ORDER BY strings, each ending in `id ASC` for a stable tiebreaker. Title sort
uses `COLLATE NOCASE`.

**D-c Genre filter via EXISTS; genres loaded in one extra query.**
`EXISTS (SELECT 1 FROM release_genres WHERE release_id = r.id AND genre IN (...))`
keeps one row per release and uses the `(release_id, genre)` primary key.
After the page query, genres for the page's ids come from one
`WHERE release_id IN (...)` query (no N+1). Placeholder lists are generated
from value counts; values are always bound.

**D-d Search with escaped LIKE.**
`title LIKE ? ESCAPE '\'` with `%`, `_` and `\` escaped in the bound value.
SQLite LIKE is case-insensitive for ASCII only; seed titles are ASCII, so this
is accepted (see Risks).

**D-e Window is today .. today + 365 days, from the injected clock.**
Matches the import's maximum offset of 365 (foundations D-a: seed dates are
relative, so the seed always lands inside this window). The detail endpoint
applies the same window so a URL never shows what the list hides.

**D-f List items omit the description.**
Cards don't show it (FR-1); the detail endpoint returns it (FR-9). This keeps
a 100-item page small.

**D-g Count and page as two queries over the same WHERE clause.**
Simple and fast at this size; the WHERE builder is shared so they can't drift.

## Indexes

No new index or migration. Existing indexes from migration 0001 serve:
- `idx_releases_date_id` - window range plus default date sort and tiebreaker.
- `idx_releases_platform_date` - platform filter within the window.
- `release_genres` primary key `(release_id, genre)` - the genre EXISTS probe.
Title search (`LIKE '%x%'`) and title sort scan the windowed rows; at 5,000
rows this stays well under budget, which task 4.1 measures.

## Dependencies

None added.

## Risks / Trade-offs

- [Non-ASCII titles are matched case-sensitively] -> acceptable for the MVP
  seed; revisit with a normalised search column if real data arrives.
- [FastAPI query-model aliases (`pageSize`) behave differently across
  versions] -> covered by tests on the exact query string the UI will send.
- [Offset pagination can skip or repeat rows if data changes between pages]
  -> data only changes on a manual re-import; acceptable.

## Migration Plan

No schema change. Deploy is restarting the API; rollback is reverting the
code. Regenerate `@ott/shared` types after the endpoints land.
