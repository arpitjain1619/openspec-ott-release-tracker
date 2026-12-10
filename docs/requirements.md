# OTT Upcoming Releases Tracker - Requirements

## Purpose
A single-page web app where visitors browse upcoming releases on Netflix,
JioHotstar and SonyLIV for the next 12 months, and filter, search and sort them.

## Assumptions
- A1  Release dates are calendar dates (ISO 8601, UTC), with no time of day.
- A2  The same title on two platforms is stored as two separate releases.
- A3  Genres come from a fixed, curated list (see Appendix A).
- A4  "Upcoming" is a rolling window: today through today + 12 months.
- A5  Poster images are external https URLs and may fail to load.
- A6  Data volume stays at or below ~5,000 releases.

## Decisions
- D1  Data enters only through a curated JSON seed/import script.
- D2  Content types are fixed: movie, documentary, show. Sports events are
      not a type. A show is stored as one release per season premiere
      (e.g. "Stranger Things - Season 5"), dated by the premiere date.
- D3  Each release belongs to exactly one platform.
- D4  Platforms are fixed: Netflix, JioHotstar, SonyLIV.
- D5  Stack: React SPA + FastAPI REST API + SQLite (monorepo).
- D6  No accounts, no admin UI, no scraping or live sync.
- D7  Filter, sort and search state lives in URL query params.
- D8  Single region (India); no per-region release dates.

## Data model: Release
| Field       | Type                              | Required | Notes                   |
|-------------|-----------------------------------|----------|-------------------------|
| id          | integer                           | yes      | system-assigned         |
| title       | string (1-200)                    | yes      | shows include season    |
| description | string (<= 2000)                  | yes      | plain text, no HTML     |
| releaseDate | ISO date                          | yes      | A1                      |
| posterUrl   | https URL                         | no       | A5; fallback if missing |
| genres      | list of Genre (1..n)              | yes      | A3                      |
| type        | movie \| documentary \| show      | yes      | D2                      |
| platform    | netflix \| jiohotstar \| sonyliv  | yes      | D3, D4                  |

## Functional requirements
- FR-1  Browse: show upcoming releases as a card grid (poster, title,
        release date, platform, type, genres).
- FR-2  Window: show only releases dated today through today + 12 months (A4).
- FR-3  Filter by platform (pick one or more).
- FR-4  Filter by type (pick one or more).
- FR-5  Filter by genre (pick one or more; match any).
- FR-6  Search by title (case-insensitive substring, debounced).
- FR-7  Sort by release date (default, ascending) or title; ties broken by
        id so ordering is stable.
- FR-8  Paginate results; page size has a default and a maximum.
- FR-9  Detail view: full description and all fields for one release,
        reachable by URL.
- FR-10 Import: a script loads and validates a JSON seed file and rejects
        invalid rows with clear errors.
- FR-11 Theme: visitors choose Light, Dark or System (default). System
        follows the device colour-scheme setting live; the choice is
        remembered in the visitor's browser only (no account, D6).
- FR-12 Lists: visitors keep up to 5 named lists of up to 10 upcoming
        releases each, in their own browser only (no account, D6). A save
        menu on every card and detail page adds a release to one or more
        lists; lists can be created, renamed and deleted (with
        confirmation). "/my-lists" shows one list at a time, soonest
        first, with a countdown, and keeps releases that are no longer
        listed, labelled as such.

## Non-functional requirements
- NFR-1 Accessibility: WCAG 2.1 AA.
- NFR-2 Performance: API p95 < 300 ms at ~5,000 rows; initial bundle
        < 250 kB gzipped.
- NFR-3 Every data view handles loading, empty, error and image-failed states.
- NFR-4 Responsive, mobile-first layout.
- NFR-5 Observability: GET /health, structured logs with request IDs.

## Out of scope (MVP)
Accounts, notifications, admin CRUD, trailers, cast/crew,
episodes, regional dates, calendar view, deployment/CI, sports events.

## Appendix A - Genres
Action, Adventure, Animation, Biography, Comedy, Crime, Drama, Family,
Fantasy, History, Horror, Music, Mystery, Reality, Romance, Sci-Fi,
Sport, Thriller, War
