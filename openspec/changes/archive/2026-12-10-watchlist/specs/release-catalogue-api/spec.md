# Spec Delta

## ADDED Requirements

### Requirement: Filter by id
The list endpoint SHALL accept `id` as a repeated parameter of positive
integers, at most 100 values, with duplicates ignored. A release matches when
its id is any of the listed values. `id` combines with every other filter,
the rolling window, sorting and pagination as AND. Ids that do not exist or
fall outside the window are simply not returned: they never cause a 404. The
envelope and `meta.total` follow the List envelope requirement (FR-12,
NFR-2).

#### Scenario: Several ids in one request
- **WHEN** a client calls `GET /api/v1/releases?id=12&id=40&id=57` and all three are in the window
- **THEN** the response is 200 with those three releases in the default date order, and `meta.total` is 3

#### Scenario: Some ids not returned
- **WHEN** a client calls `GET /api/v1/releases?id=12&id=999` and release 999 does not exist or is outside the window
- **THEN** the response is 200 with only release 12, and `meta.total` is 1

#### Scenario: No id matches
- **WHEN** none of the requested ids exist in the window
- **THEN** the response is 200 with `data` `[]` and `meta.total` 0

#### Scenario: Duplicate ids
- **WHEN** a client calls `GET /api/v1/releases?id=12&id=12`
- **THEN** release 12 is listed once and `meta.total` is 1

#### Scenario: Invalid id
- **WHEN** a client calls `GET /api/v1/releases?id=abc` or `?id=0`
- **THEN** the response is 400 with the shared error shape naming `id`

#### Scenario: Too many ids
- **WHEN** a client sends 101 `id` values
- **THEN** the response is 400 with the shared error shape naming `id`

#### Scenario: Combined with another filter
- **WHEN** a client calls `GET /api/v1/releases?id=12&id=40&platform=netflix` and only release 12 is on Netflix
- **THEN** only release 12 is listed

## MODIFIED Requirements

### Requirement: Only known parameters
The list endpoint SHALL reject any query parameter other than `platform`,
`type`, `genre`, `id`, `q`, `sort`, `page` and `pageSize` with 400.

#### Scenario: Unknown parameter
- **WHEN** a client calls `GET /api/v1/releases?limit=5`
- **THEN** the response is 400 with the shared error shape naming `limit`
