import { WATCHLISTS_STORAGE_KEY } from './watchlist';

/** The browser pieces the watchlist store depends on, injectable for tests. */
export interface WatchlistEnvironment {
  readonly read: () => string | null;
  readonly write: (value: string) => void;
  /** Fires when another tab changes the stored lists. */
  readonly subscribeToExternalChanges: (onChange: () => void) => () => void;
}

// Storage can throw on access (private modes, blocked cookies). Lists then
// live in memory for this visit, which the spec allows, so these catches
// handle the error rather than hide it.
export function createBrowserWatchlistEnvironment(view: Window): WatchlistEnvironment {
  return {
    read: () => {
      try {
        return view.localStorage.getItem(WATCHLISTS_STORAGE_KEY);
      } catch {
        return null;
      }
    },
    write: (value) => {
      try {
        view.localStorage.setItem(WATCHLISTS_STORAGE_KEY, value);
      } catch {
        // Not persisted: the change still applies for the current visit.
      }
    },
    subscribeToExternalChanges: (onChange) => {
      const listener = (event: StorageEvent) => {
        if (event.key === WATCHLISTS_STORAGE_KEY || event.key === null) onChange();
      };
      view.addEventListener('storage', listener);
      return () => {
        view.removeEventListener('storage', listener);
      };
    },
  };
}
