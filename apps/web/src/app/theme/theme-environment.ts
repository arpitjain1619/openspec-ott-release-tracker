import {
  DARK_SCHEME_QUERY,
  DARK_THEME_CLASS,
  parseThemePreference,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from './theme';

/** The browser pieces the theme depends on, injectable so tests never touch real state. */
export interface ThemeEnvironment {
  readonly readPreference: () => ThemePreference;
  readonly writePreference: (preference: ThemePreference) => void;
  readonly prefersDark: () => boolean;
  readonly subscribeToSchemeChange: (onChange: () => void) => () => void;
  readonly setDarkClass: (isDark: boolean) => void;
}

type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>;

function unsubscribeNothing() {
  return undefined;
}

// Storage can throw on access (private modes, blocked cookies). Falling back to
// "system" for this visit is the specified behaviour, so these catches handle
// the error rather than hide it.
function readFrom(getStorage: () => PreferenceStorage): ThemePreference {
  try {
    return parseThemePreference(getStorage().getItem(THEME_STORAGE_KEY));
  } catch {
    return parseThemePreference(null);
  }
}

function writeTo(getStorage: () => PreferenceStorage, preference: ThemePreference): void {
  try {
    getStorage().setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Not persisted: the choice still applies for the current visit.
  }
}

function darkSchemeQuery(view: Window): MediaQueryList | null {
  return typeof view.matchMedia === 'function' ? view.matchMedia(DARK_SCHEME_QUERY) : null;
}

export function createBrowserThemeEnvironment(view: Window): ThemeEnvironment {
  const getStorage = () => view.localStorage;
  return {
    readPreference: () => readFrom(getStorage),
    writePreference: (preference) => {
      writeTo(getStorage, preference);
    },
    prefersDark: () => darkSchemeQuery(view)?.matches ?? false,
    subscribeToSchemeChange: (onChange) => {
      const query = darkSchemeQuery(view);
      if (query === null) {
        return unsubscribeNothing;
      }
      query.addEventListener('change', onChange);
      return () => {
        query.removeEventListener('change', onChange);
      };
    },
    setDarkClass: (isDark) => {
      view.document.documentElement.classList.toggle(DARK_THEME_CLASS, isDark);
    },
  };
}
