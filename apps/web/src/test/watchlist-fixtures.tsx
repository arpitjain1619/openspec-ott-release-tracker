import { render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';

import { WatchlistProvider } from '../features/watchlist/watchlist-context';
import type { WatchlistEnvironment } from '../features/watchlist/watchlist-environment';
import { createWatchlistStore, type WatchlistStore } from '../features/watchlist/watchlist-store';
import { serializeWatchlists, type Watchlist } from '../features/watchlist/watchlist';

/** In-memory storage that tests can corrupt, break, or change "from another tab". */
export class FakeWatchlistEnvironment implements WatchlistEnvironment {
  stored: string | null = null;
  isBroken = false;
  private readonly listeners = new Set<() => void>();

  // Same contract as the browser environment: blocked storage reads as empty
  // and drops writes instead of throwing.
  readonly read = (): string | null => (this.isBroken ? null : this.stored);

  readonly write = (value: string): void => {
    if (!this.isBroken) this.stored = value;
  };

  readonly subscribeToExternalChanges = (onChange: () => void) => {
    this.listeners.add(onChange);
    return () => {
      this.listeners.delete(onChange);
    };
  };

  get listenerCount(): number {
    return this.listeners.size;
  }

  /** Simulates another tab writing new lists. */
  changeFromAnotherTab(lists: Watchlist[]): void {
    this.stored = serializeWatchlists({ lists });
    this.listeners.forEach((listener) => {
      listener();
    });
  }
}

export function sequentialIds(prefix = 'list'): () => string {
  let next = 0;
  return () => {
    next += 1;
    return `${prefix}-${String(next)}`;
  };
}

export function createTestWatchlistStore(lists: Watchlist[] = []) {
  const environment = new FakeWatchlistEnvironment();
  if (lists.length > 0) environment.stored = serializeWatchlists({ lists });
  const store = createWatchlistStore(environment, sequentialIds());
  return { environment, store };
}

export function watchlistWrapper(store: WatchlistStore) {
  return function Wrapper({ children }: { readonly children?: ReactNode }) {
    return <WatchlistProvider store={store}>{children}</WatchlistProvider>;
  };
}

export const savedList = (id: string, name: string, releaseIds: number[] = []): Watchlist => ({
  id,
  name,
  entries: releaseIds.map((releaseId) => ({
    id: releaseId,
    title: `Release ${String(releaseId)}`,
  })),
});

/** Renders inside a WatchlistProvider backed by an in-memory store. */
export function renderWithWatchlists(ui: ReactElement, lists: Watchlist[] = []) {
  const { store, environment } = createTestWatchlistStore(lists);
  return { ...render(ui, { wrapper: watchlistWrapper(store) }), store, environment };
}
