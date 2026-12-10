# Tasks

## 1. Theme tokens

- [x] 1.1 Replace `colorTokens` with `themePalettes { light, dark }` (shared `ColorToken` key type, values from design.md D2, including `on-accent`, `chrome`, `placeholder-deep`), emit `:root` / `:root.dark` channel variables and `color-scheme` from an inline Tailwind `addBase` plugin, and map every colour to `rgb(var(--color-<token>) / <alpha-value>)`; verify typecheck passes, the build CSS contains both variable blocks, and the dark theme looks unchanged when the `dark` class is set by hand
- [x] 1.2 Extend `design-tokens.test.ts` to run every contrast pair for both palettes (adding placeholder-ink on placeholder-deep, on-accent on accent-strong, accent on canvas and chrome at 3:1), assert both palettes have identical keys, and assert one generated variable uses space-separated channels; verify the test passes and fails when a light value is changed to a failing colour

## 2. Remove hard-coded colours

- [x] 2.1 Change the primary button to `text-on-accent`, the header gradient to `from-chrome`, and the poster fallback to `from-placeholder-deep`; leave `shadow-black` (exception noted in design.md D2); verify `grep` finds no `from-black` or `text-ink` on accent backgrounds, and existing button, grid, poster and shell tests plus axe checks still pass in both themes (loading, empty, error and image-fallback states rendered with and without the `dark` class)

## 3. Preference logic

- [x] 3.1 Add `src/app/theme/theme.ts` with `ThemePreference`, `ResolvedTheme`, the `THEME_PREFERENCES` list, `THEME_STORAGE_KEY = 'ott-theme-preference'`, `parseThemePreference` and `resolveTheme`; verify unit tests cover all three values, unknown values, null, and both device settings
- [x] 3.2 Add `use-theme-preference.hook.ts` with an injectable `ThemeEnvironment` (storage and `matchMedia`): default system, follows device changes only while system is selected, persists choices, survives throwing storage, toggles the `dark` class on the root element, and unsubscribes on unmount; verify hook tests with fake storage and a fake media query (no real browser state shared between tests)

## 4. No-flash loading

- [x] 4.1 Add the inline pre-paint script to `apps/web/index.html` (reads the storage key, resolves with `matchMedia`, sets the `dark` class, tolerates storage errors), and a test that reads `index.html` and asserts it uses `THEME_STORAGE_KEY` and the three preference values; verify the test passes and a production build (`npm run build`) followed by `vite preview` shows no light frame when reloading with Dark saved

## 5. Switcher UI

- [x] 5.1 Add the presentational `ThemeSwitcher` (fieldset with a visually hidden "Theme" legend, three native radios styled as a segmented control, visible focus ring via `FOCUS_RING`); verify component tests for the selected option, click and arrow-key selection calling `onChange`, the accessible group name, and no axe violations
- [x] 5.2 Call `useThemePreference()` in `App`, pass `preference` and `onThemeChange` to `AppShell`, and render the switcher in the header row (wrapping onto its own line below `sm`); verify shell and routing tests pass with the new props, keyboard Tab order reaches skip link → home link → theme options, and the switcher stays visible without horizontal scroll at 375 px

## 6. Documentation

- [x] 6.1 Add FR-11 (theme preference: Light, Dark, System default, remembered per browser) to `docs/requirements.md`, add a short "Theme" section to the README, and update the theme section of `openspec/config.yaml` to describe both palettes; verify the documents name the same token values as design.md D2

## 7. Verification

- [x] 7.1 Manual browser check at 375, 768 and 1280 px in each theme: list, filters, empty and error states, broken-poster fallback, detail hero, keyboard-only switching, device setting change while System is selected, and reload with each saved preference; record the results in this file
- [x] 7.2 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm test` and `npm run build` from the root; verify all pass with no new warnings and the initial bundle stays under 250 kB gzipped

## Review notes

- 2026-12-10: Visitor checked the running app (API on port 8010, freshly
  seeded) in a browser and confirmed both themes work: list, filters, empty
  and error states, poster fallback, detail hero, keyboard switching, device
  setting changes under System, reload with each saved preference, and the
  375/768/1280 px layouts. Before that, headless Chrome against a production
  build confirmed the pre-paint theme for all saved-preference and device
  combinations and no horizontal overflow at 375 px.

## Workflow follow-up

- Sync `specs/theme-preference` to main specs and archive the change after review.
