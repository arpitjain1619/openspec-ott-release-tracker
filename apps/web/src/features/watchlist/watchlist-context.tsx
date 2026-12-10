import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useSyncExternalStore,
} from 'react';

import type { Watchlist, WatchlistEntry } from './watchlist';
import type { DispatchResult, WatchlistStore } from './watchlist-store';

const WatchlistContext = createContext<WatchlistStore | null>(null);

export interface WatchlistProviderProps {
  readonly store: WatchlistStore;
  readonly children?: ReactNode;
}

export function WatchlistProvider({ store, children }: WatchlistProviderProps) {
  return <WatchlistContext.Provider value={store}>{children}</WatchlistContext.Provider>;
}

export interface WatchlistsApi {
  readonly lists: readonly Watchlist[];
  readonly createList: (name: string, firstEntry?: WatchlistEntry) => DispatchResult;
  readonly renameList: (listId: string, name: string) => DispatchResult;
  readonly deleteList: (listId: string) => DispatchResult;
  readonly addEntry: (listId: string, entry: WatchlistEntry) => DispatchResult;
  readonly removeEntry: (listId: string, releaseId: number) => DispatchResult;
}

function useWatchlistStore(): WatchlistStore {
  const store = useContext(WatchlistContext);
  if (store === null) {
    throw new Error('useWatchlists must be used inside a WatchlistProvider');
  }
  return store;
}

/** Lists plus typed actions; each action returns why it was refused, if it was. */
export function useWatchlists(): WatchlistsApi {
  const store = useWatchlistStore();
  const { lists } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const { dispatch } = store;

  return {
    lists,
    createList: useCallback(
      (name: string, firstEntry?: WatchlistEntry) =>
        dispatch(
          firstEntry === undefined
            ? { type: 'create', name }
            : { type: 'create', name, firstEntry },
        ),
      [dispatch],
    ),
    renameList: useCallback(
      (listId: string, name: string) => dispatch({ type: 'rename', listId, name }),
      [dispatch],
    ),
    deleteList: useCallback((listId: string) => dispatch({ type: 'delete', listId }), [dispatch]),
    addEntry: useCallback(
      (listId: string, entry: WatchlistEntry) => dispatch({ type: 'add', listId, entry }),
      [dispatch],
    ),
    removeEntry: useCallback(
      (listId: string, releaseId: number) => dispatch({ type: 'remove', listId, releaseId }),
      [dispatch],
    ),
  };
}

export function listsContaining(lists: readonly Watchlist[], releaseId: number): Watchlist[] {
  return lists.filter((list) => list.entries.some((entry) => entry.id === releaseId));
}
