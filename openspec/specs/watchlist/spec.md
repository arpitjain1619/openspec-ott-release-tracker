# watchlist Specification

## Purpose
Let visitors save upcoming releases into named lists kept in their own
browser, and see at a glance how long until each one arrives.

## Requirements

### Requirement: Create named lists
Visitors SHALL be able to create up to 5 lists. A new visitor has none. A
list name SHALL be 1 to 40 characters after trimming, and unique among the
visitor's lists, ignoring case. When 5 lists exist, creating another SHALL be
refused with the message "You can have up to 5 lists." (FR-12)

#### Scenario: Create a list
- **WHEN** a visitor creates a list named "Weekend movies"
- **THEN** the list exists, is empty, and appears in the save menu and on the My lists page

#### Scenario: Invalid name
- **WHEN** a visitor tries to create a list with a blank name, a 41-character name, or the name "weekend MOVIES" while "Weekend movies" exists
- **THEN** no list is created and a message next to the name field explains why

#### Scenario: Sixth list
- **WHEN** a visitor with 5 lists tries to create another
- **THEN** no list is created and the message "You can have up to 5 lists." is shown and announced

### Requirement: Rename and delete lists
Visitors SHALL be able to rename a list, using the same name rules as
creating one. They SHALL be able to delete a list after confirming. Deleting
removes the list and its saved releases, and does not affect other lists
(FR-12).

#### Scenario: Rename
- **WHEN** a visitor renames "Weekend movies" to "Friday night"
- **THEN** the list shows the new name everywhere and keeps its releases

#### Scenario: Delete needs confirmation
- **WHEN** a visitor chooses to delete a list
- **THEN** the page asks "Delete <name> and its saved releases?" with Delete and Cancel, and nothing is deleted until Delete is chosen

#### Scenario: Delete confirmed
- **WHEN** a visitor confirms deleting a list that holds a release also saved in another list
- **THEN** the deleted list is gone and the other list still holds that release

### Requirement: Save menu
Every release card and the release detail page SHALL have a save button. It
opens a menu with one checkbox per list, checked when the release is in that
list, and a "New list" option. Checking adds the release, unchecking removes
it, and "New list" creates a list containing the release. The button shows
whether the release is in any list. Using the menu SHALL NOT navigate
(FR-12).

#### Scenario: Save into two lists
- **WHEN** a visitor opens the save menu on "Monsoon Letters" and checks "Weekend movies" and "Family"
- **THEN** both lists contain Monsoon Letters and the save button shows it is saved

#### Scenario: Remove via the menu
- **WHEN** a visitor unchecks a list in the save menu
- **THEN** the release is removed from that list only

#### Scenario: No lists yet
- **WHEN** a visitor with no lists opens the save menu
- **THEN** the menu explains there are no lists yet and offers "New list", which creates the list with this release in it

### Requirement: Ten releases per list
Each list SHALL hold at most 10 releases. In the save menu, a full list's
checkbox SHALL be disabled for releases not already in it, and labelled
"(full)". Removing still works (FR-12).

#### Scenario: Full list
- **WHEN** "Family" holds 10 releases and a visitor opens the save menu on another release
- **THEN** the "Family" checkbox is disabled and labelled "Family (full)", and other lists can still be checked

### Requirement: Stored in this browser
Lists SHALL be stored only in the visitor's browser and restored on later
visits. No account is involved, and the server only ever receives the ids
requested to show a list (D6). Each saved release keeps its id and title, so
a release that is no longer listed can still be named (FR-12).

#### Scenario: Survives a reload
- **WHEN** a visitor creates a list, saves two releases to it and reloads
- **THEN** the list and both releases are still there

### Requirement: In step across tabs
Other open tabs of the app SHALL show list and save changes without a
reload (FR-12).

#### Scenario: Another tab
- **WHEN** a visitor has the app open in two tabs and creates a list in one
- **THEN** the other tab's header count and save menus include the new list without a reload

### Requirement: Resilient storage
Unreadable or malformed stored data SHALL be ignored, and the app starts with
no lists. Invalid entries and anything beyond the limits SHALL be dropped. If
storage is unavailable, lists still work for the current visit (FR-12).

#### Scenario: Corrupted storage
- **WHEN** the stored lists are not valid data
- **THEN** the app starts with no lists and does not show an error

#### Scenario: Storage unavailable
- **WHEN** browser storage throws on read and write
- **THEN** the visitor can still create lists and save releases for the current visit

### Requirement: Header link with count
The header SHALL contain a link to `/my-lists` named "My lists" with the
number of lists, for example "My lists (2)". The count updates immediately
(FR-12).

#### Scenario: Count updates
- **WHEN** a visitor with 1 list creates another
- **THEN** the header link reads "My lists (2)"

### Requirement: My lists page
The `/my-lists` page SHALL show one tab per list and keep the selected list
in the URL as `?list=<id>`. Missing or unknown ids select the first list.
Tabs include management controls for rename, delete and new list. The
selected list loads in one API request, soonest first. Each row shows:

- the linked title
- the platform and the date
- a countdown: "today", "tomorrow" or "in N days", in UTC days
- a remove button

(FR-12)

#### Scenario: Releases by date
- **WHEN** the selected list holds releases dated in 94 days and in 3 days
- **THEN** the 3-day release is first with "in 3 days", then the other with "in 94 days"

#### Scenario: Switching lists
- **WHEN** a visitor selects the "Family" tab
- **THEN** the URL becomes `/my-lists?list=<Family id>` and Family's releases are shown

#### Scenario: Remove from the page
- **WHEN** a visitor removes a row
- **THEN** the row disappears from that list only, and focus moves to the next row's remove button, or to the list heading if none remain

### Requirement: My lists page states
The page SHALL show:

- a no-lists state that explains how lists work and offers "New list"
- an empty-list state that links to the release list
- a loading state
- an error state with "Try again" that keeps the saved data

No API request is made for an empty list (NFR-3).

#### Scenario: No lists
- **WHEN** a visitor with no lists opens `/my-lists`
- **THEN** the page explains lists, offers "New list", and makes no API request

#### Scenario: Empty list
- **WHEN** the selected list has no releases
- **THEN** the page says the list is empty, links to the release list, and makes no API request

#### Scenario: Loading
- **WHEN** the page is waiting for the releases API
- **THEN** a busy placeholder is shown and announced politely

#### Scenario: Request fails
- **WHEN** the releases API cannot be reached
- **THEN** an error and a "Try again" button are shown, and no saved release is removed

### Requirement: No longer listed releases
A saved release that the API does not return, because it is past or outside
the 12-month window, SHALL stay in its list. It is shown after the listed
releases, with its saved title, the label "No longer listed", no detail link
and a remove button. It is never removed automatically (FR-12, A4).

#### Scenario: Release has left the window
- **WHEN** a saved release is no longer returned by the API
- **THEN** its row shows the saved title, the label "No longer listed" and a remove button, below the listed releases

### Requirement: Watchlist accessibility and layout
Watchlist controls SHALL be keyboard operable, with the shared focus ring and
AA contrast in both themes. The save button SHALL be named after its release
and expose whether its menu is open. Escape closes the menu and returns
focus to the button. List tabs use tab semantics. Rows stack below `sm`, with
no horizontal scrolling at 375 px (NFR-1, NFR-4).

#### Scenario: Keyboard save
- **WHEN** a keyboard user tabs to a card's save button, presses Enter, checks a list with Space and presses Escape
- **THEN** the release is saved to that list, the menu closes and focus is back on the save button

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches a card's save button
- **THEN** it is announced as "Save Monsoon Letters to a list", with its expanded state

#### Scenario: Narrow screen
- **WHEN** My lists is viewed at 375 px wide
- **THEN** each release is a stacked card and the page does not scroll horizontally
