# Design: foundations-and-seed

## Context

The repository is empty apart from OpenSpec config and `docs/requirements.md`.
See proposal.md for motivation. Behaviour is defined in
`specs/release-import/spec.md` and `specs/api-runtime/spec.md`.

## Goals / Non-Goals

**Goals:**
- A monorepo where `lint`, `typecheck`, `test` and `build` run from the root.
- An API that starts, logs, reports health and returns the shared error shape.
- A `releases` schema ready for the filters, sort and search in `releases-api`.
- A repeatable import that loads a realistic sample catalogue.

**Non-Goals:**
- Any `/releases` endpoint or release UI.
- Automated or scheduled data refresh.

## Repository layout

Fits the monorepo structure in project config:

```
apps/api/        FastAPI app, migrations, import CLI (Python, pyproject)
apps/web/        React + Vite + Tailwind shell (npm workspace)
packages/shared/ types generated from the API OpenAPI schema (npm workspace)
seed/            releases.json (sample data, relative dates)
.nvmrc, package.json (workspaces, root scripts), .env.example, README.md
```

## Layer breakdown

```
apps/api/src/
  common/      config (pydantic-settings), JSON log formatter, request-id
               middleware, domain exceptions + global exception handler,
               db connection provider, clock provider, constants
  health/      health_router.py  -> health_service.py  -> health_repository.py
  releases/    release_entity.py, release_import_dto.py (Pydantic, extra=forbid)
               releases_import_service.py  (validation rules, duplicate check)
               releases_repository.py      (replace-all in one transaction)
               releases_import_cli.py      (argv/IO only, calls the service)
  migrations/  0001_create_releases.sql, migration runner
```

The CLI plays the router role: it parses input and maps outcomes to exit
codes, and never touches SQL. Web: `apps/web` has an `App` container and a
presentational `AppShell` (header + empty main region) only.

## Decisions

**D-a Seed dates are relative (`releaseOffsetDays`).**
The seed stores day offsets; the import resolves them against the injected
clock's today (UTC). Re-running the import keeps the catalogue inside the
12-month window forever. Alternative: absolute dates - rejected for the seed
because rows go stale and fall out of the window. The import still accepts
`releaseDate` so absolute rows can be added later without a format change.
The rolling-window filter (FR-2) lives in `releases-api`, not in the import.

**D-b Data source: hand-written sample seed.**
The seed is fictional but realistic: about 60-100 releases spread across all
three platforms, all three types and most genres, with offsets near 0 and
365 to exercise window edges, and a few rows with no poster or a broken
poster URL to exercise the image fallback (NFR-3). Posters use an https
placeholder image service. No third-party API or scraping (D6). Alternative:
real data via TMDB or manual curation - dropped by product decision for the MVP.
Revised in `releases-ui` (theme revision): every seed row now has a stable
stock poster; the image fallback is exercised by unit tests instead.

**D-c Genres in a join table.**
`release_genres(release_id, genre)` instead of a JSON column, so the genre
filter (FR-5) is a parameterised indexed query. Allowed values are enforced
in the import service from one constant list matching Appendix A.

**D-d Migrations: numbered SQL files with a tiny runner.**
A `schema_migrations` table records applied versions; files apply in order,
forward-only. Alternative: Alembic - rejected because it brings SQLAlchemy,
which we do not otherwise need with stdlib `sqlite3`.

**D-e Import is replace-all in a single transaction.**
Validate everything first, then delete and insert inside one transaction, so
a failure leaves the previous catalogue intact (spec: all-or-nothing).

**D-f JSON logging with stdlib.**
A custom `logging.Formatter` emits JSON; request ID travels via a
`contextvars` variable set by middleware. No extra logging package.

## Schema (migration 0001)

```
releases(id INTEGER PK, title TEXT NOT NULL, description TEXT NOT NULL,
         release_date TEXT NOT NULL  -- ISO YYYY-MM-DD,
         poster_url TEXT NULL, type TEXT NOT NULL CHECK(type IN (...)),
         platform TEXT NOT NULL CHECK(platform IN (...)),
         UNIQUE(title, platform, release_date))
release_genres(release_id INTEGER REFERENCES releases ON DELETE CASCADE,
               genre TEXT NOT NULL, PRIMARY KEY(release_id, genre))
```

Indexes:
- `idx_releases_date_id (release_date, id)` - window filter + default sort with
  stable id tiebreaker (FR-2, FR-7).
- `idx_releases_platform_date (platform, release_date)` - platform filter (FR-3).
- `idx_release_genres_genre (genre, release_id)` - genre filter (FR-5).
Type has only 3 values and title search is substring `LIKE`; neither gets an
index. At ~5,000 rows a scan stays well under the 300 ms p95 budget.

## Dependencies

API: `fastapi` (framework, D5); `uvicorn` (ASGI server);
`pydantic-settings` (validated env config); dev: `pytest`; `httpx2` (HTTP
client behind FastAPI's TestClient; Starlette deprecates `httpx` for it);
`mypy` (strict typing); `ruff` (lint + format).

Web: `react`, `react-dom`; `vite` + `@vitejs/plugin-react` (build/dev server);
`typescript`; `tailwindcss` v3 + `postcss` + `autoprefixer` (UI standard; v3
keeps tokens in `tailwind.config.ts`); `eslint`, `@eslint/js`,
`typescript-eslint` (strict type-aware lint), `eslint-plugin-react-hooks`
(hook rules), `eslint-plugin-jsx-a11y` (catch accessibility mistakes),
`globals`; `prettier`; `vitest` + `jsdom` (component tests),
`@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`
(DOM assertions), `@testing-library/user-event` (keyboard tests);
`@types/react`, `@types/react-dom`, `@types/node` (type definitions);
`size-limit` + `@size-limit/file` (fail build over 250 kB gzipped).
Shared: `openapi-typescript` (generate `packages/shared` types), `typescript`,
`prettier`.

CSS exception: `apps/web/src/index.css` holds only the three `@tailwind`
directives, which Tailwind requires as its entry point; no custom CSS is added.

## Risks / Trade-offs

- [Sample titles mistaken for real announcements] -> titles are clearly
  fictional; `releases-ui` may label the catalogue as sample data.
- [Dates shift on every re-import] -> intended; tests use a fixed clock so
  resolved dates are deterministic.
- [Placeholder image service is unavailable] -> image-failed fallback (NFR-3)
  covers it; no app behaviour depends on the images loading.

## Migration Plan

Fresh database: run migrations, then `import seed/releases.json`. Rollback is
deleting the local SQLite file; nothing is deployed (deployment out of scope).
