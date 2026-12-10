# release-browsing-ui Specification

## Purpose

The visitor-facing screens of the tracker: browse upcoming releases as a grid,
narrow them with filters, search and sort, page through them, and open one
release, with state kept in the URL.

## Requirements

### Requirement: Release grid
The home page SHALL show the current page of releases as cards with poster,
title, release date (e.g. "14 Mar 2027"), platform name, type and genres,
in the order returned by the API (FR-1, FR-2). Each card links to its detail
page.

#### Scenario: Releases shown
- **WHEN** a visitor opens `/` and the API returns 20 releases
- **THEN** 20 cards are shown, each with poster, title, formatted date, platform, type and genres

#### Scenario: Card opens detail
- **WHEN** a visitor activates a card's title link
- **THEN** the browser navigates to `/releases/{id}` for that release

### Requirement: Grid loading, empty and error states
While a list request is pending the grid SHALL show placeholder cards and
mark the region busy; when no release matches it SHALL say so and offer to
clear filters; when the request fails it SHALL show an error with a retry
button (NFR-3).

#### Scenario: Loading
- **WHEN** the list request has not completed
- **THEN** placeholder cards are shown and the results region has `aria-busy="true"`

#### Scenario: Empty
- **WHEN** the API returns `data` `[]`
- **THEN** the page shows "No upcoming releases match your filters" and a "Clear filters" button that resets the URL to `/`

#### Scenario: Error and retry
- **WHEN** the list request fails with a network error or a 4xx/5xx response
- **THEN** an error message and a "Try again" button are shown, and activating the button repeats the request

### Requirement: Poster image fallback
Posters SHALL load lazily from their https URL with `referrerpolicy="no-referrer"`,
a fixed 2:3 aspect ratio and alt text naming the title. A missing or failed
poster SHALL be replaced by a placeholder showing the title (NFR-3, A5).

#### Scenario: No poster URL
- **WHEN** a release has `posterUrl` null
- **THEN** the card shows the placeholder with the title, at the same size as a poster

#### Scenario: Poster fails to load
- **WHEN** the poster image errors
- **THEN** it is replaced by the placeholder without changing the card's layout

### Requirement: Filters, search and sort
A filter panel SHALL offer platform, type and genre checkboxes (multi-select),
a title search box and a sort select (release date soonest/latest, title A-Z/Z-A).
Changing any of them SHALL reset to page 1 and reload results. Search waits
300 ms after typing stops (FR-3 to FR-7).

#### Scenario: Filter by platform
- **WHEN** a visitor checks "Netflix" and "SonyLIV"
- **THEN** the URL gains `platform=netflix&platform=sonyliv`, `page` is removed, and only those platforms' releases are shown

#### Scenario: Debounced search
- **WHEN** a visitor types "monsoon" quickly
- **THEN** one request with `q=monsoon` is sent 300 ms after the last keystroke, not one per keystroke

#### Scenario: Sort by title
- **WHEN** a visitor chooses "Title A-Z"
- **THEN** the URL has `sort=title` and results are requested in that order

### Requirement: State in the URL
Filter, search, sort and page state SHALL live in the URL query params using
the API's parameter names, so a copied URL reproduces the view after reload
(D7). Unknown or invalid params in the URL SHALL be ignored, never sent to
the API.

#### Scenario: Reload keeps the view
- **WHEN** a visitor reloads `/?type=show&genre=Drama&sort=-releaseDate&page=2`
- **THEN** the controls show those selections and page 2 of drama shows, latest first, is loaded

#### Scenario: Invalid URL params
- **WHEN** a visitor opens `/?platform=primevideo&page=abc&sort=popularity`
- **THEN** those values are ignored and the default first page is loaded without a 400 error

### Requirement: Pagination controls
The page SHALL show the result count, the current page and total pages, and
previous/next controls disabled at the ends. Paging keeps the other filters.
Ordering is stable because the API breaks ties by id (FR-7, FR-8).

#### Scenario: Next page
- **WHEN** 72 releases match at 20 per page and the visitor activates "Next" on page 1
- **THEN** the URL has `page=2`, "Page 2 of 4" is shown, and focus moves to the results heading

#### Scenario: Last page
- **WHEN** the visitor is on page 4 of 4
- **THEN** "Next" is disabled and "Previous" is enabled

### Requirement: Release detail page
`/releases/:id` SHALL show the poster, title, full description, formatted
release date, platform, type and genres, and a "Back to results" link that
returns to the list with its previous query params (FR-9). It has loading,
error and image-fallback states like the grid.

#### Scenario: Detail shown
- **WHEN** a visitor opens `/releases/12` and the API returns release 12
- **THEN** all its fields, including the full description, are shown and the document title includes the release title

#### Scenario: Not found
- **WHEN** the API returns 404 for the id, or the id in the URL is not a positive integer
- **THEN** the page shows "Release not found" with a link back to the list, and no request is made for a non-numeric id

### Requirement: Responsive layout
The layout SHALL be mobile-first (NFR-4): below `md` the filter panel is
collapsed behind a "Filters" toggle button above the grid; from `md` it is a
sidebar beside the grid. The grid shows 2 columns by default, 3 from `sm`,
3 from `md` (beside the sidebar), 4 from `lg` and 5 from `xl`.

#### Scenario: Mobile
- **WHEN** the viewport is narrower than `md`
- **THEN** filters are hidden until the "Filters" button (with `aria-expanded`) is activated, and cards show in 2 columns

#### Scenario: Desktop
- **WHEN** the viewport is `lg` or wider
- **THEN** filters show as a sidebar and cards show in 4 columns

### Requirement: Accessibility
All screens SHALL meet WCAG 2.1 AA (NFR-1): semantic landmarks and headings,
labelled controls (checkbox groups in fieldsets with legends), full keyboard
operation with visible focus, AA contrast from the design tokens, and an
`aria-live="polite"` region announcing the result count after each update.

#### Scenario: Result announcement
- **WHEN** results finish loading after a filter change
- **THEN** a polite live region announces e.g. "12 releases found"

#### Scenario: Keyboard only
- **WHEN** a visitor uses only the keyboard
- **THEN** every filter, the search box, sort, pagination and every card link can be reached and operated, with a visible focus ring

### Requirement: Sample data notice
The header SHALL state that the catalogue is sample data, so fictional
titles are not mistaken for real announcements (D1).

#### Scenario: Notice visible
- **WHEN** any page is shown
- **THEN** the header includes the text "Sample data"
