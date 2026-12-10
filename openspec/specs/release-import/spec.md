# release-import Specification

## Purpose

Loads upcoming release data for Netflix, JioHotstar and SonyLIV from a
curated JSON seed file into the catalogue, enforcing the release data model so
that only valid releases ever reach the database.

## Requirements

### Requirement: Import releases from a JSON file
The import script SHALL read a JSON array of releases from a given file path
and store each valid release in the catalogue (FR-10, D1). It is the only way
data enters the catalogue (D6).

#### Scenario: Valid file is imported
- **WHEN** the script runs against a file containing 3 valid releases
- **THEN** the catalogue contains those 3 releases
- **AND** the script prints a summary of 3 imported, 0 rejected and exits with code 0

#### Scenario: Missing or unreadable file
- **WHEN** the script runs with a path that does not exist or is not valid JSON
- **THEN** the script exits with a non-zero code and an error naming the file
- **AND** the catalogue is unchanged

#### Scenario: Empty array
- **WHEN** the script runs against a file containing `[]`
- **THEN** the script reports 0 imported, 0 rejected and exits with code 0

### Requirement: Required release fields
Each release SHALL have a title (1-200 chars), description (1-2000 chars,
plain text), a date (see date requirements), at least one genre, type and
platform; posterUrl is optional. Unknown fields SHALL be rejected (FR-10).

#### Scenario: Missing required field
- **WHEN** a release has no `title`
- **THEN** that release is rejected with an error naming its index and the field `title`

#### Scenario: Unknown field
- **WHEN** a release includes a field `trailerUrl`
- **THEN** that release is rejected with an error naming the unknown field

#### Scenario: Poster omitted
- **WHEN** a valid release has no `posterUrl`
- **THEN** it is imported with no poster

### Requirement: Exactly one date field
Each release SHALL give exactly one of `releaseDate` (absolute) or
`releaseOffsetDays` (relative to the import date). Every stored release has
an absolute ISO date (A1, A4).

#### Scenario: Both date fields given
- **WHEN** a release has both `releaseDate` and `releaseOffsetDays`
- **THEN** that release is rejected with an error naming both fields

#### Scenario: No date field given
- **WHEN** a release has neither `releaseDate` nor `releaseOffsetDays`
- **THEN** that release is rejected with an error naming both fields

### Requirement: Absolute release date format
`releaseDate` SHALL be an ISO 8601 calendar date (YYYY-MM-DD) with no time of
day (A1, D8).

#### Scenario: Valid date
- **WHEN** a release has `releaseDate` `2027-03-14`
- **THEN** it is imported with that date

#### Scenario: Date with time or partial date
- **WHEN** a release has `releaseDate` `2027-03-14T10:00:00Z` or `2027-03`
- **THEN** that release is rejected with an error naming the field `releaseDate`

### Requirement: Relative release date
`releaseOffsetDays` SHALL be an integer from 0 to 365, stored as the import
date (UTC) plus that many days, so seed data stays inside the rolling window
(A4, FR-2).

#### Scenario: Offset resolved against import date
- **WHEN** the import runs on 2026-12-09 and a release has `releaseOffsetDays` 45
- **THEN** it is stored with release date 2027-01-23

#### Scenario: Offset out of range
- **WHEN** a release has `releaseOffsetDays` -1 or 366
- **THEN** that release is rejected with an error naming the field `releaseOffsetDays`

### Requirement: Fixed platform, type and genre values
platform SHALL be one of netflix, jiohotstar, sonyliv (D4); type SHALL be one
of movie, documentary, show (D2); every genre SHALL come from the curated
list in docs/requirements.md Appendix A (A3).

#### Scenario: Unknown platform
- **WHEN** a release has `platform` `primevideo`
- **THEN** that release is rejected with an error listing the allowed platforms

#### Scenario: Unknown type
- **WHEN** a release has `type` `sports`
- **THEN** that release is rejected with an error listing the allowed types

#### Scenario: Unknown genre
- **WHEN** a release has genres `["Drama", "Cooking"]`
- **THEN** that release is rejected with an error naming `Cooking`

### Requirement: Poster URL must be https
When present, posterUrl SHALL be an absolute https URL; the app never hosts
images (A5).

#### Scenario: Non-https poster
- **WHEN** a release has `posterUrl` `http://example.com/p.jpg`
- **THEN** that release is rejected with an error naming the field `posterUrl`

### Requirement: Import is all-or-nothing
If any release in the file is invalid, the script SHALL import nothing,
report every rejected release with its index and reasons, and exit non-zero,
so the catalogue never holds a half-imported file (FR-10).

#### Scenario: One invalid release among valid ones
- **WHEN** a file has 4 valid releases and 1 with an unknown platform
- **THEN** no releases are imported
- **AND** the script reports the invalid release's index and reason and exits with a non-zero code

### Requirement: Re-import replaces the catalogue
A successful import SHALL replace the full catalogue with the file's contents,
so the file stays the single source of truth (D1).

#### Scenario: Running import twice
- **WHEN** a file with 5 releases is imported, then a file with 3 different releases is imported
- **THEN** the catalogue contains only the 3 releases from the second file

### Requirement: Same title on multiple platforms
A title released on two platforms SHALL be stored as two separate releases
(A2, D3). An exact duplicate (same title, platform and resolved release date)
in one file SHALL be rejected.

#### Scenario: Same title, two platforms
- **WHEN** a file has "Example Film" on netflix and "Example Film" on sonyliv
- **THEN** both are imported as separate releases

#### Scenario: Exact duplicate
- **WHEN** a file has "Example Film" on netflix on 2027-03-14 twice
- **THEN** the second occurrence is rejected as a duplicate
