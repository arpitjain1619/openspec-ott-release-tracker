# Tasks

## 1. Contracts and shared pieces

- [x] 1.1 Add `common/pagination.py` (DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, `PageMeta` DTO with camelCase aliases) and `get_clock` in `common/dependencies.py`; verify mypy passes and a test shows `get_clock` can be overridden with a fixed clock
- [x] 1.2 Add `Release` entity, `release_criteria.py` (`ReleaseCriteria`, `SortOption` with fixed ORDER BY mapping ending in `id ASC`); verify unit tests that every sort option maps to a clause ending in `id ASC`
- [x] 1.3 Add `ReleaseListQuery` DTO (repeatable platform/type/genre, trimmed `q` 1-100, sort, page >= 1, pageSize 1-100, extra="forbid") and response DTOs; verify unit tests for defaults, each invalid value, and the unknown-parameter rejection

## 2. Query repository (in-memory SQLite tests)

- [x] 2.1 Implement `releases_query_repository.py` list query: shared WHERE builder for window, platform, type, genre EXISTS and escaped title LIKE; count + page queries; genres for the page in one extra query; verify tests for each filter alone, combined filters, genre match-any, case-insensitive search, literal `%`/`_`, every sort with same-date id tiebreaker, page offsets and empty result
- [x] 2.2 Implement `find_by_id`; verify tests for an existing id (all fields, genres alphabetical) and an unknown id returning nothing

## 3. Service and router

- [x] 3.1 Implement `releases_query_service.py`: window from the clock (today .. today + 365), criteria from the query DTO, `NotFoundError` for unknown or out-of-window ids; verify tests with a fixed clock for window edges (day before, today, today + 365, day after) and out-of-window detail
- [x] 3.2 Implement `releases_router.py` with `GET /api/v1/releases` and `GET /api/v1/releases/{id}` and register it in `main.py`; verify endpoint tests for every spec scenario: default envelope, no matches, repeated params, unknown filter value 400, unknown sort 400, unknown parameter 400 naming it, pageSize 101 / page 0 400, page past the end, detail 200, unknown id 404, `abc` / `0` id 400
- [x] 3.3 Run the API against the seeded database and call both endpoints with curl, including `pageSize=5&sort=title&platform=netflix`; verify responses match the spec envelope and the request ID header is present

## 4. Performance and contract

- [x] 4.1 Add a performance test that loads 5,000 generated releases into a temporary database and runs list queries for default, each filter, search, each sort, and detail; verify p95 < 300 ms for each
- [x] 4.2 Regenerate `@ott/shared` types (`npm run generate:types`) and export `ReleaseSummary`, `ReleaseDetail`, `ReleaseList`, `ReleaseListQuery` param types from `packages/shared/src/index.ts`; verify `npm run typecheck` passes for shared
- [x] 4.3 Add an "API endpoints" section to README listing both endpoints, their parameters and limits; verify each example URL in it returns 200 against the seeded database

## 5. Final checks

- [x] 5.1 Run lint, format check, typecheck and tests across all workspaces from the root; verify all pass with no warnings
