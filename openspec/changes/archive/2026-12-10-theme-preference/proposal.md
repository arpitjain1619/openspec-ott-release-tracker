# Proposal

## Why

The UI only has a dark theme. Visitors who read better on a light page, or
whose device is set to light mode, have no choice. Letting visitors pick
Light, Dark or System, with System following the device setting, makes the
tracker comfortable in any environment.

## What Changes

- Add a light palette alongside the existing dark one. Both use the same token
  names, so components keep classes like `bg-canvas` and `text-ink`.
- Add a "Theme" control to the header with three options: Light, Dark and
  System. System is the default and follows the device's
  `prefers-color-scheme` setting, live.
- Remember the visitor's choice in this browser only (localStorage). No
  accounts and no sync, in line with D6.
- Apply the theme before first paint so a reload never flashes the wrong
  theme.
- Replace the four hard-coded `black` colour utilities with theme tokens so
  gradients and the poster fallback read well in both themes.
- Extend the contrast test to check every text pair in both palettes.
- Add FR-11 (theme preference) to `docs/requirements.md`.

Agent: none. This change adds no automated agent, trigger or tool.

## Out of scope

- Everything on the MVP out-of-scope list (accounts, watchlists,
  notifications, admin CRUD, trailers, cast/crew, episodes, regional dates,
  calendar view, deployment/CI).
- Syncing the preference across devices or browsers.
- Extra themes (high contrast, sepia), custom accent colours, or scheduled
  switching.
- Any API or database change.

## Capabilities

### New Capabilities

- `theme-preference`: Light, dark and system themes. Covers the switcher
  control, how the choice is stored and applied, following the device
  setting, flash-free loading, and contrast in both palettes (FR-11, NFR-1,
  NFR-3, NFR-4).

### Modified Capabilities

None. The browsing behaviour in `release-browsing-ui` is unchanged. The
new capability owns colour and contrast per theme.

## Impact

- `apps/web/tailwind.config.ts`: the palettes are defined once per theme in
  TypeScript, emitted as CSS variables, and the Tailwind colours point at
  them.
- `apps/web/index.html`: a small inline script applies the stored theme
  before first paint.
- New `apps/web/src/app/theme/` module: preference type, storage and
  resolution logic, `useThemePreference` hook and `ThemeSwitcher` component.
  The app shell renders the switcher.
- Four components lose their hard-coded `black` utilities.
- Tests: design-token contrast for both palettes, hook, switcher, and shell.
- No new dependencies. The bundle grows by well under 2 kB.
- Docs: README (theme section) and `docs/requirements.md` (FR-11).
