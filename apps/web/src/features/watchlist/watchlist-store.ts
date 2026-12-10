import { parseWatchlists } from './parse-watchlists';
import {
  addEntry,
  createList,
  deleteList,
  type Outcome,
  type Refusal,
  removeEntry,
  renameList,
  serializeWatchlists,
  type WatchlistEntry,
  type WatchlistsState,
} from './watchlist';
import {
  createBrowserWatchlistEnvironment,
  type WatchlistEnvironment,
} from './watchlist-environment';

export type WatchlistAction =
  | { readonly type: 'create'; readonly name: string; readonly firstEntry?: WatchlistEntry }
  | { readonly type: 'rename'; readonly listId: string; readonly name: string }
  | { readonly type: 'delete'; readonly listId: string }
  | { readonly type: 'add'; readonly listId: string; readonly entry: WatchlistEntry }
  | { readonly type: 'remove'; readonly listId: string; readonly releaseId: number };

export type DispatchResult =
  | { readonly ok: true; readonly listId?: string }
  | { readonly ok: false; readonly reason: Refusal };

export interface WatchlistStore {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => WatchlistsState;
  readonly dispatch: (action: WatchlistAction) => DispatchResult;
}

function apply(state: WatchlistsState, action: WatchlistAction, newId: string): Outcome {
  switch (action.type) {
    case 'create':
      return createList(state, action.name, newId, action.firstEntry);
    case 'rename':
      return renameList(state, action.listId, action.name);
    case 'delete':
      return deleteList(state, action.listId);
    case 'add':
      return addEntry(state, action.listId, action.entry);
    case 'remove':
      return removeEntry(state, action.listId, action.releaseId);
  }
}

/** The store the running app uses: real browser storage and random list ids. */
export function createBrowserWatchlistStore(view: Window = window): WatchlistStore {
  return createWatchlistStore(createBrowserWatchlistEnvironment(view), () =>
    view.crypto.randomUUID(),
  );
}

/** One shared, persisted source of truth for every list control (design D3). */
export function createWatchlistStore(
  environment: WatchlistEnvironment,
  createId: () => string,
): WatchlistStore {
  let state = parseWatchlists(environment.read());
  const listeners = new Set<() => void>();
  let stopExternal: (() => void) | null = null;

  const publish = (next: WatchlistsState) => {
    state = next;
    listeners.forEach((listener) => {
      listener();
    });
  };

  const refreshFromStorage = () => {
    const next = parseWatchlists(environment.read());
    if (serializeWatchlists(next) !== serializeWatchlists(state)) publish(next);
  };

  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      stopExternal ??= environment.subscribeToExternalChanges(refreshFromStorage);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && stopExternal !== null) {
          stopExternal();
          stopExternal = null;
        }
      };
    },
    dispatch: (action) => {
      const newId = action.type === 'create' ? createId() : '';
      const outcome = apply(state, action, newId);
      if (!outcome.ok) return outcome;
      environment.write(serializeWatchlists(outcome.state));
      publish(outcome.state);
      return action.type === 'create' ? { ok: true, listId: newId } : { ok: true };
    },
  };
}
