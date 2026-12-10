# OTT Upcoming Releases Tracker

Browse upcoming movies, documentaries and shows on Netflix, JioHotstar and
SonyLIV for the next 12 months. Requirements live in
[`docs/requirements.md`](docs/requirements.md).

```
apps/api/         FastAPI REST API, SQLite migrations, import CLI (Python)
apps/web/         React + Vite + Tailwind single-page app
packages/shared/  API contract types generated from the API's OpenAPI schema
seed/             Sample release data (releases.json)
```

## Prerequisites

- Node 24 (pinned in `.nvmrc`; run `nvm use`)
- Python 3.10 or newer

## Setup

```sh
nvm use
npm run setup                                # npm install + API virtualenv in apps/api/.venv
cp apps/api/.env.example apps/api/.env       # adjust values if needed
cp apps/web/.env.example apps/web/.env.local # points the UI at the API
```

## Database

```sh
npm run db:migrate   # creates apps/api/data/ott.sqlite and applies migrations
npm run db:seed      # replaces the catalogue with seed/releases.json
```

`db:seed` runs `python -m ott_api.releases.releases_import_cli <file>` from
`apps/api`. The import is all-or-nothing: if any release is invalid, nothing is
imported and every rejected row is logged with its index and reasons. A
successful import replaces the whole catalogue.

Seed rows use `releaseOffsetDays` (days after the import date), so re-running
`npm run db:seed` keeps the sample catalogue inside the 12-month window. Rows
may instead give an absolute `releaseDate` (`YYYY-MM-DD`).

## Run

```sh
npm run dev:api   # API on http://localhost:8000 (health: /api/v1/health)
npm run dev:web   # web app on http://localhost:5173
```

Open http://localhost:5173:

- **`/`** lists upcoming releases as cards (poster, title, date, platform,
  type, genres). Filter by platform, type and genre, search titles, sort, and
  page through results. All of this lives in the URL, so a link reproduces the
  view. Below the `md` breakpoint the filters sit behind a "Filters" button.
- **`/releases/:id`** shows one release with its full description. "Back to
  results" returns to the list exactly as you left it.

### Theme

The header has a **Theme** control with Light, Dark and System. System is the
default and follows your device's light/dark setting, switching live when it
changes. Your choice is saved in this browser only (localStorage key
`ott-theme-preference`); clear site data to reset it.

Both themes use the same colour token names (`bg-canvas`, `text-ink`, ...).
Their values are defined once in `themePalettes` in
`apps/web/tailwind.config.ts`; `src/app/design-tokens.test.ts` checks every
pair for WCAG AA contrast in both themes.

### My lists

Save releases into up to **5 named lists** of up to **10 releases** each. Use
the bookmark button on any card (or "Save to list" on a detail page) to tick
the lists a release belongs to, or create a new list from the same menu.
**My lists (n)** in the header opens `/my-lists`, which shows one list at a
time (the selected list is in the URL as `?list=<id>`), soonest release first,
with a countdown. From there you can rename or delete a list (deleting asks
first) and remove releases.

Lists are saved in this browser only (localStorage key `ott-watchlists`); there
is no account and nothing is sent to the server except the ids needed to show a
list. A release that has passed or left the 12-month window stays in its list,
labelled "No longer listed", until you remove it.

Re-seeding the database can renumber releases, so saved entries may then show
as "No longer listed" or point at a different release. Clear site data (or the
`ott-watchlists` key) after re-seeding to start fresh.

### Using a different API port

If port 8000 is taken (for example by another web server), run the API on
another port and point the UI at it in `apps/web/.env.local`, then restart
`npm run dev:web` (Vite reads env files at startup):

```sh
cd apps/api && .venv/bin/uvicorn ott_api.main:create_app --factory --port 8010
# apps/web/.env.local
VITE_API_BASE_URL=http://localhost:8010/api/v1
```

The API's `OTT_CORS_ORIGINS` must include the UI's origin
(`http://localhost:5173` by default).

## API endpoints

All paths are under `/api/v1`. Errors always use one shape:
`{ "statusCode", "error", "message", "details"? }` (400 invalid parameters,
404 unknown id, 503 database unavailable). Interactive docs: `/docs`.

| Endpoint              | Returns                                                        |
| --------------------- | -------------------------------------------------------------- |
| `GET /health`         | `{ "status": "ok", "database": "ok" }`                         |
| `GET /releases`       | `{ "data": [ReleaseSummary], "meta": { page, pageSize, total } }` |
| `GET /releases/{id}`  | One release with its full `description`                        |

Only releases dated from today (UTC) through today + 365 days are returned;
a detail request for a release outside that window is a 404.

`GET /releases` query parameters (anything else is a 400):

| Parameter  | Values                                                    | Default       |
| ---------- | --------------------------------------------------------- | ------------- |
| `platform` | `netflix`, `jiohotstar`, `sonyliv`; repeat for several    | all           |
| `type`     | `movie`, `documentary`, `show`; repeat for several        | all           |
| `genre`    | a genre from `docs/requirements.md` Appendix A; repeat, matches any | all |
| `q`        | title text, 1-100 characters, case-insensitive            | none          |
| `sort`     | `releaseDate`, `-releaseDate`, `title`, `-title` (ties by id) | `releaseDate` |
| `page`     | integer >= 1                                              | `1`           |
| `pageSize` | integer 1-100                                             | `20`          |
| `id`       | release id (integer >= 1); repeat for several, at most 100 | all           |

Examples (default port 8000):

```sh
curl "http://localhost:8000/api/v1/releases"
curl "http://localhost:8000/api/v1/releases?platform=netflix&platform=sonyliv&type=show"
curl "http://localhost:8000/api/v1/releases?genre=Drama&genre=Crime&q=monsoon&sort=-releaseDate"
curl "http://localhost:8000/api/v1/releases?pageSize=5&page=2&sort=title"
curl "http://localhost:8000/api/v1/releases?id=4&id=12&pageSize=2"
curl "http://localhost:8000/api/v1/releases/1"
```

If port 8000 is taken, run the API on another port, for example
`cd apps/api && .venv/bin/uvicorn ott_api.main:create_app --factory --port 8010`.

## Shared API types

`packages/shared` holds TypeScript types generated from the API's OpenAPI
schema. The web app imports contract types from `@ott/shared` and never
redefines them. After changing API request or response models, run:

```sh
npm run generate:types   # writes packages/shared/openapi.json and src/api-types.ts
```

## Scripts (from the repository root)

| Script                   | What it does                                          |
| ------------------------ | ----------------------------------------------------- |
| `npm run setup`          | Install Node packages and the API virtualenv          |
| `npm run lint`           | ESLint + Prettier (web, shared), Ruff (api)           |
| `npm run format`         | Apply Prettier, ESLint and Ruff fixes                 |
| `npm run typecheck`      | `tsc --noEmit` (web, shared), mypy strict (api)       |
| `npm run test`           | Vitest (web), pytest (api)                            |
| `npm run build`          | Web build; fails if the JS bundle exceeds 250 kB gzip |
| `npm run generate:types` | Regenerate `@ott/shared` types from the API schema    |
| `npm run db:migrate`     | Apply database migrations                             |
| `npm run db:seed`        | Import `seed/releases.json`                           |
| `npm run dev:api`        | Run the API with reload                               |
| `npm run dev:web`        | Run the web dev server                                |

## Environment variables

API variables are read from the environment or `apps/api/.env`. See
`apps/api/.env.example`.

| Variable            | Required | Default           | Meaning                                    |
| ------------------- | -------- | ----------------- | ------------------------------------------ |
| `OTT_DATABASE_PATH` | no       | `data/ott.sqlite` | SQLite file, relative to `apps/api`        |
| `OTT_CORS_ORIGINS`  | yes      | -                 | Comma-separated allowed origins; no `*`    |
| `OTT_LOG_LEVEL`     | no       | `INFO`            | `DEBUG`, `INFO`, `WARNING` or `ERROR`      |

Web variables are read by Vite from `apps/web/.env.local` at dev/build time.
See `apps/web/.env.example`.

| Variable            | Required | Example                        | Meaning                          |
| ------------------- | -------- | ------------------------------ | -------------------------------- |
| `VITE_API_BASE_URL` | yes      | `http://localhost:8000/api/v1` | API base URL including `/api/v1` |

## Troubleshooting

- `npm run setup` works even when Python was installed without `ensurepip`
  (the `python3-venv` package): `apps/api/scripts/setup.sh` then creates the
  virtualenv without pip and installs into it with the host `pip --python`.
# openspec-ott-release-tracker
