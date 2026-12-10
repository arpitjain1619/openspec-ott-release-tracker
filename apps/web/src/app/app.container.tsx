import { useState } from 'react';
import { BrowserRouter, useLocation } from 'react-router';

import { listLinkStateFrom } from '../features/releases/back-link';
import { useWatchlists, WatchlistProvider } from '../features/watchlist/watchlist-context';
import {
  createBrowserWatchlistStore,
  type WatchlistStore,
} from '../features/watchlist/watchlist-store';

import { AppShell } from './app-shell.component';
import { AppRoutes } from './app-router';
import { useThemePreference } from './theme/use-theme-preference.hook';

export const APP_NAME = 'OTT Release Tracker';
export const APP_TAGLINE = 'Upcoming on Netflix, JioHotstar and SonyLIV';

export interface AppProps {
  /** Injected by tests; the app creates a browser-backed store once otherwise. */
  readonly watchlistStore?: WatchlistStore;
}

export function App({ watchlistStore }: AppProps) {
  const [store] = useState(() => watchlistStore ?? createBrowserWatchlistStore());

  return (
    <WatchlistProvider store={store}>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </WatchlistProvider>
  );
}

function AppContent() {
  const { preference, setPreference } = useThemePreference();
  const { lists } = useWatchlists();
  const location = useLocation();

  return (
    <AppShell
      appName={APP_NAME}
      tagline={APP_TAGLINE}
      themePreference={preference}
      onThemeChange={setPreference}
      listCount={lists.length}
      listsLinkState={listLinkStateFrom(location.pathname, location.search, location.state)}
    >
      <AppRoutes />
    </AppShell>
  );
}
