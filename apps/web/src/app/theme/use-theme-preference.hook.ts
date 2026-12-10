import { useCallback, useLayoutEffect, useState, useSyncExternalStore } from 'react';

import { resolveTheme, type ResolvedTheme, type ThemePreference } from './theme';
import { createBrowserThemeEnvironment, type ThemeEnvironment } from './theme-environment';

export interface ThemePreferenceState {
  readonly preference: ThemePreference;
  readonly resolvedTheme: ResolvedTheme;
  readonly setPreference: (preference: ThemePreference) => void;
}

let browserEnvironment: ThemeEnvironment | null = null;

function getBrowserEnvironment(): ThemeEnvironment {
  browserEnvironment ??= createBrowserThemeEnvironment(window);
  return browserEnvironment;
}

/** Light, dark or follow-the-device theme, remembered in this browser (FR-11). */
export function useThemePreference(
  environment: ThemeEnvironment = getBrowserEnvironment(),
): ThemePreferenceState {
  const [preference, setPreferenceState] = useState(environment.readPreference);
  // Always subscribed: resolveTheme ignores the device unless "system" is selected.
  const prefersDark = useSyncExternalStore(
    environment.subscribeToSchemeChange,
    environment.prefersDark,
  );
  const resolvedTheme = resolveTheme(preference, prefersDark);

  // Layout effect: switch the root class before the browser paints the new state.
  useLayoutEffect(() => {
    environment.setDarkClass(resolvedTheme === 'dark');
  }, [environment, resolvedTheme]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setPreferenceState(next);
      environment.writePreference(next);
    },
    [environment],
  );

  return { preference, resolvedTheme, setPreference };
}
