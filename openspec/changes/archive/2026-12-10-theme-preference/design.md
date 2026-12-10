# Design

## Context

See proposal.md (Why) and `specs/theme-preference/spec.md` for behaviour.

Current state in `apps/web`:

- Colours are defined once as hex values in `colorTokens` in
  `tailwind.config.ts`. Components use only token classes (`bg-canvas`,
  `text-ink`, ...). The only exceptions are four hard-coded `black` utilities:
  - the header gradient (`from-black`)
  - the poster-fallback gradient (`from-black`)
  - the card and detail shadows (`shadow-black`, `shadow-black/50`)
- Three token classes use opacity modifiers: `via-canvas/80`,
  `to-canvas/30` (detail hero) and `bg-accent-strong/90` (button hover).
- The primary button uses `text-ink` on `bg-accent-strong`. That works only
  while ink is white.
- `src/app/design-tokens.test.ts` checks contrast of one palette, read from
  `colorTokens`.
- There is no `localStorage` or `matchMedia` use yet. `index.css` holds only
  the three `@tailwind` directives.

## Goals / Non-Goals

**Goals:**
- Components keep their existing token class names. Theme switching happens
  below them, not through `dark:` variants on every element.
- Each palette is defined once, in TypeScript, so the contrast test and the
  CSS come from the same values.
- The theme is correct on the first paint.

**Non-Goals:**
- Theming the browser's own UI beyond `color-scheme` (scrollbars, form
  controls follow it automatically).
- Animated theme transitions.

## Decisions

### D1. Palettes as CSS variables generated from TypeScript

`tailwind.config.ts` exports `themePalettes: { light, dark }`. Both palettes
have exactly the same keys, enforced by a shared `Record<ColorToken, Hex>`
type. A small inline Tailwind plugin (`addBase`) emits:

- `:root { --color-canvas: 245 245 245; ... ; color-scheme: light }`
- `:root.dark { --color-canvas: 20 20 20; ... ; color-scheme: dark }`

`theme.extend.colors` maps every token to
`rgb(var(--color-<token>) / <alpha-value>)`. Storing channels rather than hex
keeps the opacity modifiers (`/30`, `/80`, `/90`) working.

- *Alternative: Tailwind `darkMode: 'class'` with `dark:` variants.* Rejected:
  it doubles every colour class in JSX and is easy to miss on new components.
- *Alternative: hand-written variables in `index.css`.* Rejected: the values
  would live in both CSS and TypeScript, and the contrast test could drift
  from what ships. Generating them keeps "tokens defined once" and adds no
  custom CSS file.

### D2. Token set and palettes

The existing tokens are kept. Three are added so that nothing in JSX needs a
raw colour:

- `on-accent`: text on `accent-strong`.
- `chrome`: the header gradient start.
- `placeholder-deep`: the poster-fallback gradient start.

| Token | Dark | Light | Used for |
| --- | --- | --- | --- |
| canvas | #141414 | #f5f5f5 | page background |
| surface | #1f1f1f | #ffffff | inputs, pills, mobile filter panel |
| ink | #ffffff | #141414 | body text |
| muted | #b3b3b3 | #595959 | secondary text, legends |
| accent | #e50914 | #e50914 | app name (large bold), focus ring |
| accent-strong | #b20710 | #b20710 | primary button background |
| on-accent | #ffffff | #ffffff | primary button text |
| chrome | #000000 | #ffffff | header gradient start |
| placeholder | #2f2f2f | #e5e5e5 | skeletons, fallback gradient end |
| placeholder-deep | #000000 | #c4c4c4 | fallback gradient start |
| placeholder-ink | #e5e5e5 | #262626 | fallback title text |

Contrast was checked while drafting. The lowest ratios are:

- light muted on canvas: 6.42
- light muted on placeholder: 5.56
- light accent on canvas: 4.40 (needs 3:1)
- dark accent on canvas: 3.84 (needs 3:1)
- on-accent on accent-strong: 7.17

Changes in JSX:

- The primary button changes `text-ink` to `text-on-accent`.
- The header changes `from-black` to `from-chrome`.
- The poster fallback changes `from-black` to `from-placeholder-deep`.
- Shadows stay `shadow-black/*`. A shadow is not text, and black reads as
  depth on both backgrounds.

The token rule in config forbids hex in JSX, not the named `black` shadow.
This exception is recorded here.

### D3. Preference model and storage

`ThemePreference = 'light' | 'dark' | 'system'` and
`ResolvedTheme = 'light' | 'dark'`. They live in `src/app/theme/theme.ts`
with pure helpers:

- `parseThemePreference(value: unknown): ThemePreference`. Unknown values
  become `'system'`.
- `resolveTheme(preference, prefersDark: boolean): ResolvedTheme`.

The choice is stored under the localStorage key `ott-theme-preference`.
Reads and writes are wrapped in `try`/`catch`, because storage can throw in
private modes. A failed write keeps the choice in React state only for that
visit, as the spec requires. These catches handle the error by falling back,
which the error-handling rules allow. The failure is not logged, because
there is nothing actionable and `console` is banned.

- *Alternative: a cookie.* Rejected: the API never needs it (D6), and a
  cookie would be sent on every request.

### D4. Applying the theme: `useThemePreference` hook

`src/app/theme/use-theme-preference.hook.ts`:

- It holds the preference, initialised from storage.
- It subscribes to `matchMedia('(prefers-color-scheme: dark)')` change
  events while the preference is `'system'`. It unsubscribes on unmount and
  when the preference changes.
- It sets or removes the `dark` class on `document.documentElement`. The
  variables in D1 switch with that class, so no component re-renders for
  colours.
- It returns `{ preference, resolvedTheme, setPreference }`.

`window.matchMedia` and `localStorage` are reached through a small injected
`ThemeEnvironment` (default: the real `window`). Tests pass fakes, so no real
browser state is shared between tests.

### D5. No flash: inline script in `index.html`

A classic inline `<script>` of about 10 lines sits in `<head>`, before the
stylesheet. It reads the storage key, resolves the theme with `matchMedia`,
and adds the `dark` class before first paint. It duplicates the
resolve logic in D3 on purpose, because it must run before any bundle
loads.

A unit test reads `index.html` and asserts that the script uses the same
storage key constant and the same three preference values, so the two
cannot drift silently.

The app sets no Content Security Policy today. If one is added, it must hash
this script.

- *Alternative: apply the theme in `main.tsx`.* Rejected: the bundle runs
  after the first paint, so dark-preference users would see a light flash
  (spec: No wrong-theme flash).

### D6. Switcher component and placement

`ThemeSwitcher` (`src/app/theme/theme-switcher.component.tsx`) is
presentational. It takes `{ preference, onChange }`.

It renders a `fieldset` with a visually hidden legend "Theme" and three
native radio inputs (Light, Dark, System), styled as a segmented control:

- labels are the click targets
- the selected option uses `bg-surface text-ink`
- the focus ring comes from `FOCUS_RING` via `peer-focus-visible`

Native radios provide arrow-key movement and screen-reader semantics without
ARIA work, and match the existing checkbox-group pattern.

`App` calls `useThemePreference()` once and passes the values to `AppShell`,
which renders the switcher in the header row. The header is already
`flex-col` below `sm` and a row from `sm` up, so the switcher wraps
naturally on narrow screens. The sample-data note keeps `sm:ml-auto`, and
the switcher follows it.

Layers:

| Layer | Pieces |
| --- | --- |
| Container | `App` (`app.container.tsx`) owns the hook |
| Presentational | `AppShell` and `ThemeSwitcher` take props only |
| Logic | `theme.ts` (pure) and `use-theme-preference.hook.ts` |

### D7. Tests

| Test | What it checks |
| --- | --- |
| `design-tokens.test.ts` | Every text pair in each palette (`it.each` over `['light', 'dark']`). The focus ring meets 3:1, and so does accent text, because the app name is large bold text. The two palettes have the same keys. |
| `theme.test.ts` | Parsing and resolving, including unknown values. |
| `use-theme-preference.hook.test.tsx` | Default `'system'`; following a fake media-query change; ignoring it when explicit; persisting; storage that throws; unsubscribing on unmount; the `dark` class on the root element. |
| `theme-switcher.component.test.tsx` | Selection, arrow keys, the legend name, and axe. |
| `index-html-theme-script.test.ts` | The inline script uses the shared key and the three values. |
| Shell and app tests | Updated to pass the new props. |

## Risks / Trade-offs

- [The inline script and the hook disagree after a future edit] → the
  `index.html` test checks the key and the values, and both paths go
  through the same three values.
- [Light theme has fewer brand cues] → red stays as the accent and the app
  name colour in both themes.
- [Opacity modifiers stop working if variables are written as hex] → the
  plugin emits space-separated channels, and a test asserts the
  generated format for one token.
- [`shadow-black` looks heavy on light cards] → acceptable for the MVP. It
  can become a `shadow` token later without a spec change.
- [Default changes for visitors whose device is light] → they now see the
  light theme on first visit. This is what "System" means. They can pick
  Dark once, and the choice is remembered.

## Migration Plan

Frontend only. No API, database or seed change.

- **Deploy:** rebuild the web app.
- **Rollback:** revert the change. Stored `ott-theme-preference` values are
  then simply ignored.

## Open Questions

None.
