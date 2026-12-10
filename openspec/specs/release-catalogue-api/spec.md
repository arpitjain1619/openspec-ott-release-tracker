# release-catalogue-api Specification

## Purpose

Read-only HTTP access to the upcoming releases catalogue: a filtered, searched,
sorted and paginated list, and a single-release lookup, for the web app.

## Requirements

### Requirement: List envelope
`GET /api/v1/releases` SHALL return 200 with `{ data: ReleaseSummary[], meta:
{ page, pageSize, total } }`, where `total` counts all matching releases across
pages. A summary has id, title, releaseDate, posterUrl (nullable), genres
(alphabetical), type and platform (FR-1, FR-8).

#### Scenario: Default list
- **WHEN** a client calls `GET /api/v1/releases` with no parameters and 30 releases are in the window
- **THEN** the response is 200 with 20 items in `data` and `meta` `{ page: 1, pageSize: 20, total: 30 }`

#### Scenario: No matches
- **WHEN** the filters match no releases
- **THEN** the response is 200 with `data` `[]` and `meta.total` 0

### Requirement: Rolling window
The list SHALL include only releases dated from today through today + 365
days inclusive, where today is the current UTC date from the injected clock
(FR-2, A1, A4).

#### Scenario: Window edges
- **WHEN** today is 2026-12-09 and releases exist on 2026-12-08, 2026-12-09, 2027-12-09 and 2027-12-10
- **THEN** only the releases on 2026-12-09 and 2027-12-09 are listed

### Requirement: Filter by platform, type and genre
`platform`, `type` and `genre` SHALL each accept one or more values as
repeated parameters. Values within one parameter match any; different
parameters combine with AND. A release matches `genre` if it has any listed
genre (FR-3, FR-4, FR-5).

#### Scenario: Multiple platforms
- **WHEN** a client calls `GET /api/v1/releases?platform=netflix&platform=sonyliv`
- **THEN** only Netflix and SonyLIV releases are listed

#### Scenario: Combined filters
- **WHEN** a client calls `GET /api/v1/releases?type=show&genre=Drama&genre=Crime`
- **THEN** only shows having Drama or Crime among their genres are listed

#### Scenario: Unknown filter value
- **WHEN** a client calls `GET /api/v1/releases?platform=primevideo`
- **THEN** the response is 400 with the shared error shape listing the invalid value

### Requirement: Search by title
`q` SHALL match releases whose title contains it, case-insensitively for
ASCII letters, with `%` and `_` treated literally. It is trimmed and must be
1-100 characters (FR-6).

#### Scenario: Case-insensitive substring
- **WHEN** a client calls `GET /api/v1/releases?q=monsoon`
- **THEN** releases titled "Monsoon Letters" and "Iron Monsoon" are listed

#### Scenario: Wildcard characters are literal
- **WHEN** a client calls `GET /api/v1/releases?q=50%25` (the text `50%`)
- **THEN** only titles containing the literal text `50%` are listed

#### Scenario: Search too long
- **WHEN** `q` is longer than 100 characters
- **THEN** the response is 400 with the shared error shape

### Requirement: Sort with stable tiebreaker
`sort` SHALL be one of `releaseDate` (default), `-releaseDate`, `title` or
`-title` (a leading `-` means descending). Title sorting is case-insensitive.
Ties are always broken by ascending id, so paging is stable (FR-7, FR-8).

#### Scenario: Default sort
- **WHEN** a client lists releases without `sort`
- **THEN** releases are ordered by releaseDate ascending, then id ascending

#### Scenario: Same date
- **WHEN** releases with ids 7 and 3 share a release date and `sort=-releaseDate`
- **THEN** release 3 appears before release 7

#### Scenario: Unknown sort field
- **WHEN** a client calls `GET /api/v1/releases?sort=popularity`
- **THEN** the response is 400 with the shared error shape listing the allowed sort values

### Requirement: Pagination limits
`page` SHALL be an integer >= 1 (default 1) and `pageSize` an integer from 1
to 100 (default 20). A page beyond the last returns an empty `data` with the
correct `total` (FR-8).

#### Scenario: Second page
- **WHEN** 30 releases match and a client requests `page=2&pageSize=20`
- **THEN** `data` holds the 21st to 30th releases in sort order

#### Scenario: Page past the end
- **WHEN** 30 releases match and a client requests `page=5`
- **THEN** the response is 200 with `data` `[]` and `meta.total` 30

#### Scenario: Page size over the maximum
- **WHEN** a client requests `pageSize=101` or `page=0`
- **THEN** the response is 400 with the shared error shape

### Requirement: Only known parameters
The list endpoint SHALL reject any query parameter other than `platform`,
`type`, `genre`, `q`, `sort`, `page` and `pageSize` with 400.

#### Scenario: Unknown parameter
- **WHEN** a client calls `GET /api/v1/releases?limit=5`
- **THEN** the response is 400 with the shared error shape naming `limit`

### Requirement: Release detail
`GET /api/v1/releases/{id}` SHALL return 200 with the release's id, title,
description, releaseDate, posterUrl (nullable), genres (alphabetical), type
and platform, for a release inside the rolling window (FR-9).

#### Scenario: Existing release
- **WHEN** a client calls `GET /api/v1/releases/12` and release 12 is in the window
- **THEN** the response is 200 with all fields of release 12, including its full description

#### Scenario: Unknown id
- **WHEN** a client calls `GET /api/v1/releases/99999` and no such release exists
- **THEN** the response is 404 with the shared error shape and `error` `NotFound`

#### Scenario: Release outside the window
- **WHEN** release 5 is dated before today
- **THEN** `GET /api/v1/releases/5` returns 404, consistent with the list

#### Scenario: Invalid id
- **WHEN** a client calls `GET /api/v1/releases/abc` or `GET /api/v1/releases/0`
- **THEN** the response is 400 with the shared error shape

### Requirement: Response time
Both endpoints SHALL answer within 300 ms at the 95th percentile with about
5,000 releases in the catalogue (NFR-2).

#### Scenario: Large catalogue
- **WHEN** the catalogue holds 5,000 releases and the list is queried with each filter, search and sort combination used by the UI
- **THEN** the 95th percentile response time is under 300 ms
