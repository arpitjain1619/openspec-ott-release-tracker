# Tasks

## 1. Monorepo scaffold

- [x] 1.1 Add root `package.json` (npm workspaces `apps/web`, `packages/shared`, engines node 24), `.nvmrc`, `.gitignore` (excludes `.env`, build output, `*.sqlite`); verify `npm install` succeeds on Node 24
- [x] 1.2 Create `apps/api` with `pyproject.toml` (fastapi, uvicorn, pydantic-settings; dev: pytest, httpx, mypy strict, ruff) and the `src/` layout from design.md; verify `pytest` runs (0 tests) and `mypy` passes
- [x] 1.3 Add root scripts `lint`, `typecheck`, `test`, `build` that run across web, shared and api; verify each runs from the root and exits 0

## 2. API runtime (spec: api-runtime)

- [x] 2.1 Implement `common/config` with pydantic-settings (DB path, CORS origins, log level) failing fast on invalid values; add `.env.example`; verify tests "fails startup when CORS allowlist is empty" and "fails startup when log level is invalid" pass
- [x] 2.2 Implement JSON log formatter and request-id middleware (reuse or generate `X-Request-Id`, log method/path/status/durationMs); verify tests for both request-id scenarios and the log line fields pass
- [x] 2.3 Implement domain exceptions and the global exception handler producing `{ statusCode, error, message, details? }`; verify tests "returns 404 shape for unknown route" and "returns 500 shape without stack trace" pass
- [x] 2.4 Add CORS middleware from the configured allowlist; verify tests for allowed and disallowed origins pass
- [x] 2.5 Implement health router -> service -> repository at `GET /api/v1/health`; verify tests "returns 200 ok when database answers" and "returns 503 when database cannot be queried" pass

## 3. Schema and migrations

- [x] 3.1 Write migration runner (ordered, forward-only, `schema_migrations` table) and `0001_create_releases.sql` with tables, CHECK constraints, unique key and the three indexes from design.md; verify tests on in-memory SQLite: "applies 0001 once", "skips already-applied migrations", and indexes exist

## 4. Release import (spec: release-import)

- [x] 4.1 Define release import DTO (Pydantic, extra=forbid) and constants for platforms, types and genres (Appendix A); verify unit tests for every field rule in the spec (missing field, unknown field, title/description length, exactly one date field, date format, offset range, https poster, unknown platform/type/genre)
- [x] 4.2 Implement import service: validate all rows, resolve `releaseOffsetDays` against the injected clock, collect errors with index, detect exact duplicates; verify tests with a fixed clock "stores 2027-01-23 for offset 45 on 2026-12-09", "rejects whole file when one row is invalid", "rejects exact duplicate", "keeps same title on two platforms"
- [x] 4.3 Implement releases repository `replace_all` in one transaction (releases + release_genres); verify in-memory SQLite tests "second import replaces first" and "failed write leaves previous catalogue intact"
- [x] 4.4 Implement import CLI (path arg, summary output, exit codes, missing/invalid JSON file handling); verify tests for valid file, empty array, missing file and invalid JSON scenarios
- [x] 4.5 Document migrate + import commands in README; verify the documented commands run as written on a fresh checkout

## 5. Sample seed data

- [x] 5.1 Write `seed/releases.json` with 60-100 fictional releases using `releaseOffsetDays`: all three platforms and types, most genres, offsets at 0 and 365 plus spread between, a same-title-two-platforms pair, and a few rows with no or broken https poster URLs; verify the import CLI loads it with 0 rejected
- [x] 5.2 Add a test that imports the committed `seed/releases.json` with a fixed clock and asserts every platform and type is present and all dates fall within today..today+365; verify it passes

## 6. Web shell and shared types

- [x] 6.1 Create `apps/web` with Vite, React, TypeScript strict, Tailwind (design tokens in theme config), ESLint + Prettier, Vitest + Testing Library; verify `npm run build -w apps/web` succeeds
- [x] 6.2 Add `App` container and memoised `AppShell` presentational component (semantic header + empty main landmark); verify component test renders landmarks, keyboard focus is visible on the header link, and text contrast meets AA (no data view yet, so loading/empty/error states are not applicable)
- [x] 6.3 Add `size-limit` with a 250 kB gzipped budget to the web build; verify the build fails when the limit is temporarily lowered below the current size
- [x] 6.4 Set up `packages/shared` generation from the API OpenAPI schema with `openapi-typescript`; verify generated types include the health response and error shape and typecheck passes
- [x] 6.5 Document setup, scripts and env vars for web and shared in README; verify a fresh clone reaches a running API and web shell following it

## 7. Final checks

- [x] 7.1 End-to-end check: fresh DB -> migrate -> import seed -> `GET /api/v1/health` returns 200 and the web shell loads; verify by running the README steps
- [x] 7.2 Run lint, format check and typecheck across all workspaces; verify all pass with no warnings
