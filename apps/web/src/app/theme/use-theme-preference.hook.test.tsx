import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { DARK_SCHEME_QUERY, DARK_THEME_CLASS, THEME_STORAGE_KEY } from './theme';
import { createBrowserThemeEnvironment, type ThemeEnvironment } from './theme-environment';
import { useThemePreference } from './use-theme-preference.hook';

/** A fake device colour-scheme query that tests can flip. */
class FakeSchemeQuery {
  matches: boolean;
  readonly listeners = new Set<() => void>();

  constructor(matches: boolean) {
    this.matches = matches;
  }

  addEventListener(_type: 'change', listener: () => void) {
    this.listeners.add(listener);
  }

  removeEventListener(_type: 'change', listener: () => void) {
    this.listeners.delete(listener);
  }

  change(matches: boolean) {
    this.matches = matches;
    this.listeners.forEach((listener) => {
      listener();
    });
  }
}

class FakeStorage {
  readonly values = new Map<string, string>();
  isBroken = false;

  getItem(key: string): string | null {
    if (this.isBroken) throw new Error('SecurityError');
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.isBroken) throw new Error('QuotaExceededError');
    this.values.set(key, value);
  }
}

function fakeEnvironment({ prefersDark = false, stored = null as string | null } = {}) {
  const query = new FakeSchemeQuery(prefersDark);
  const storage = new FakeStorage();
  if (stored !== null) storage.values.set(THEME_STORAGE_KEY, stored);
  const view = {
    localStorage: storage,
    matchMedia: (media: string) => {
      expect(media).toBe(DARK_SCHEME_QUERY);
      return query;
    },
    document,
  } as unknown as Window;
  const environment: ThemeEnvironment = createBrowserThemeEnvironment(view);
  return { environment, query, storage };
}

const isRootDark = () => document.documentElement.classList.contains(DARK_THEME_CLASS);

describe('useThemePreference', () => {
  afterEach(() => {
    document.documentElement.classList.remove(DARK_THEME_CLASS);
  });

  it('defaults to system and follows a dark device', () => {
    const { environment } = fakeEnvironment({ prefersDark: true });
    const { result } = renderHook(() => useThemePreference(environment));

    expect(result.current.preference).toBe('system');
    expect(result.current.resolvedTheme).toBe('dark');
    expect(isRootDark()).toBe(true);
  });

  it('shows light when the device states no preference', () => {
    const { environment } = fakeEnvironment({ prefersDark: false });
    const { result } = renderHook(() => useThemePreference(environment));

    expect(result.current.resolvedTheme).toBe('light');
    expect(isRootDark()).toBe(false);
  });

  it('follows device changes while system is selected', () => {
    const { environment, query } = fakeEnvironment({ prefersDark: false });
    const { result } = renderHook(() => useThemePreference(environment));

    act(() => {
      query.change(true);
    });

    expect(result.current.resolvedTheme).toBe('dark');
    expect(isRootDark()).toBe(true);
  });

  it('ignores device changes while an explicit theme is selected', () => {
    const { environment, query } = fakeEnvironment({ stored: 'dark' });
    const { result } = renderHook(() => useThemePreference(environment));

    act(() => {
      query.change(false);
    });

    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('applies and remembers an explicit choice', () => {
    const { environment, storage } = fakeEnvironment({ prefersDark: true });
    const { result } = renderHook(() => useThemePreference(environment));

    act(() => {
      result.current.setPreference('light');
    });

    expect(result.current.resolvedTheme).toBe('light');
    expect(isRootDark()).toBe(false);
    expect(storage.values.get(THEME_STORAGE_KEY)).toBe('light');
  });

  it('restores a saved preference', () => {
    const { environment } = fakeEnvironment({ prefersDark: false, stored: 'dark' });
    const { result } = renderHook(() => useThemePreference(environment));

    expect(result.current.preference).toBe('dark');
    expect(isRootDark()).toBe(true);
  });

  it('treats an unknown saved value as system', () => {
    const { environment } = fakeEnvironment({ prefersDark: true, stored: 'sepia' });
    const { result } = renderHook(() => useThemePreference(environment));

    expect(result.current.preference).toBe('system');
    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('still switches for the visit when storage throws', () => {
    const { environment, storage } = fakeEnvironment({ prefersDark: true });
    storage.isBroken = true;
    const { result } = renderHook(() => useThemePreference(environment));

    expect(result.current.preference).toBe('system');
    act(() => {
      result.current.setPreference('light');
    });

    expect(result.current.resolvedTheme).toBe('light');
    expect(isRootDark()).toBe(false);
  });

  it('stops listening to the device on unmount', () => {
    const { environment, query } = fakeEnvironment();
    const { unmount } = renderHook(() => useThemePreference(environment));
    expect(query.listeners.size).toBe(1);

    unmount();

    expect(query.listeners.size).toBe(0);
  });

  it('works in a browser without matchMedia', () => {
    const view = { localStorage: new FakeStorage(), document } as unknown as Window;
    const { result } = renderHook(() => useThemePreference(createBrowserThemeEnvironment(view)));

    expect(result.current.resolvedTheme).toBe('light');
  });
});
