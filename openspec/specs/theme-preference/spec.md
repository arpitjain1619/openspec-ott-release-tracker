# theme-preference Specification

## Purpose

Let visitors view the tracker in a light or dark theme, or follow their
device's setting, and remember that choice in their browser.

## Requirements

### Requirement: Theme options
The app SHALL offer three theme preferences: Light, Dark and System (FR-11).
Light and Dark always show that theme. System shows the theme that matches
the device's colour-scheme setting, and shows the light theme when the
device states no preference. System is the default for a first visit.

#### Scenario: First visit follows the device
- **WHEN** a visitor with no saved preference opens the app on a device set to dark mode
- **THEN** the dark theme is shown and the switcher shows System as selected

#### Scenario: Device states no preference
- **WHEN** a visitor with no saved preference opens the app on a device that reports no colour-scheme preference
- **THEN** the light theme is shown and System is selected

#### Scenario: Explicit choice overrides the device
- **WHEN** a visitor on a device set to dark mode selects Light
- **THEN** the light theme is shown immediately, without a page reload

### Requirement: Following device changes
While System is selected, the app SHALL switch theme as soon as the device's
colour-scheme setting changes, without a reload. While Light or Dark is
selected, device changes SHALL have no effect (FR-11).

#### Scenario: Device switches while System is selected
- **WHEN** System is selected and the device changes from light to dark mode
- **THEN** the app switches to the dark theme without a reload

#### Scenario: Device switches while Dark is selected
- **WHEN** Dark is selected and the device changes to light mode
- **THEN** the app stays in the dark theme

### Requirement: Remembered preference
The app SHALL remember the selected preference in the visitor's browser and
restore it on later visits and reloads. Nothing is sent to the API, and no
account is involved (D6). If browser storage is unavailable or holds an
unknown value, the app SHALL behave as if System were selected, and switching
SHALL still work for the current visit (FR-11).

#### Scenario: Preference survives a reload
- **WHEN** a visitor selects Dark and reloads the page
- **THEN** the dark theme is shown and Dark is selected

#### Scenario: Storage unavailable
- **WHEN** browser storage throws on read and write
- **THEN** the app shows the System theme on load, and selecting Light still switches to the light theme for that visit

#### Scenario: Unknown stored value
- **WHEN** the stored preference is a value other than light, dark or system
- **THEN** the app treats it as System

### Requirement: No wrong-theme flash
The page SHALL be painted in the resolved theme from the first frame, on both
the list and detail pages, including on a full reload (FR-11, NFR-1).

#### Scenario: Reload with a saved dark preference
- **WHEN** a visitor with Dark saved reloads the detail page on a device set to light mode
- **THEN** the first paint already uses the dark background, with no light frame before it

### Requirement: Theme switcher control
The header SHALL contain a control labelled "Theme" with the options Light,
Dark and System as a single-choice group, and the current preference
selected. It SHALL be fully operable by keyboard with a visible focus ring,
and expose its name and selected option to assistive technology (FR-11,
NFR-1). Below the `sm` breakpoint it wraps onto its own line in the header.
From `sm` up it sits in the header row. It never causes horizontal scrolling
at 375 px (NFR-4).

#### Scenario: Keyboard selection
- **WHEN** a keyboard user tabs to the Theme control and uses the arrow keys to move to Dark
- **THEN** Dark becomes selected, the dark theme is applied, and focus stays on the control

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches the control
- **THEN** it is announced as the "Theme" group with three options and the selected one identified

#### Scenario: Narrow screen
- **WHEN** the page is 375 px wide
- **THEN** the switcher is fully visible in the header and the page does not scroll horizontally

### Requirement: Contrast and states in both themes
Every text and background pair in both themes SHALL meet WCAG 2.1 AA
contrast: 4.5:1 for normal text, 3:1 for large text and for the focus ring
against the page background. The loading, empty, error and image-failed
states, and the detail page hero, SHALL remain legible in both themes
(NFR-1, NFR-3).

#### Scenario: Light theme contrast
- **WHEN** the light theme is active
- **THEN** body text, secondary text, button text and poster-fallback text all meet 4.5:1 against their backgrounds

#### Scenario: Poster fallback in the light theme
- **WHEN** a poster fails to load while the light theme is active
- **THEN** the fallback box shows the title with AA contrast and no hard-coded black background

#### Scenario: Error state in the dark theme
- **WHEN** the list request fails while the dark theme is active
- **THEN** the error message and "Try again" button are shown with AA contrast
