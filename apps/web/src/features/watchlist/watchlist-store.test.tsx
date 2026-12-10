import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createTestWatchlistStore,
  FakeWatchlistEnvironment,
  savedList,
  sequentialIds,
  watchlistWrapper,
} from '../../test/watchlist-fixtures';
import { useWatchlists } from './watchlist-context';
import { createBrowserWatchlistEnvironment } from './watchlist-environment';
import { createWatchlistStore } from './watchlist-store';
import { WATCHLISTS_STORAGE_KEY } from './watchlist';

const monsoon = { id: 1, title: 'Monsoon Letters' };

describe('watchlist store', () => {
  it('creates, saves, renames and deletes lists and persists every change', () => {
    const { environment, store } = createTestWatchlistStore();

    const created = store.dispatch({ type: 'create', name: 'Weekend', firstEntry: monsoon });
    expect(created).toEqual({ ok: true, listId: 'list-1' });
    store.dispatch({ type: 'rename', listId: 'list-1', name: 'Friday night' });
    store.dispatch({ type: 'add', listId: 'list-1', entry: { id: 2, title: 'Black Ice' } });

    const restored = createWatchlistStore(environment, sequentialIds()).getSnapshot();
    expect(restored.lists).toEqual([
      { id: 'list-1', name: 'Friday night', entries: [monsoon, { id: 2, title: 'Black Ice' }] },
    ]);

    store.dispatch({ type: 'delete', listId: 'list-1' });
    expect(createWatchlistStore(environment, sequentialIds()).getSnapshot().lists).toEqual([]);
  });

  it('returns the refusal reason and leaves state and storage untouched', () => {
    const { environment, store } = createTestWatchlistStore([savedList('a', 'Family')]);
    const before = environment.stored;

    expect(store.dispatch({ type: 'create', name: 'family' })).toEqual({
      ok: false,
      reason: 'duplicate',
    });
    expect(environment.stored).toBe(before);
  });

  it('still works for the visit when storage throws', () => {
    const environment = new FakeWatchlistEnvironment();
    environment.isBroken = true;
    const store = createWatchlistStore(environment, sequentialIds());

    expect(store.getSnapshot().lists).toEqual([]);
    expect(store.dispatch({ type: 'create', name: 'Family' })).toEqual({
      ok: true,
      listId: 'list-1',
    });
    expect(store.getSnapshot().lists).toHaveLength(1);
  });

  it('starts empty when stored data is corrupted', () => {
    const environment = new FakeWatchlistEnvironment();
    environment.stored = '{not json';

    expect(createWatchlistStore(environment, sequentialIds()).getSnapshot().lists).toEqual([]);
  });

  it('notifies subscribers when another tab changes the lists', () => {
    const { environment, store } = createTestWatchlistStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    environment.changeFromAnotherTab([savedList('x', 'From tab two', [5])]);

    expect(listener).toHaveBeenCalledOnce();
    expect(store.getSnapshot().lists[0]?.name).toBe('From tab two');
    unsubscribe();
    expect(environment.listenerCount).toBe(0);
  });

  it('keeps the same snapshot when another tab writes identical lists', () => {
    const lists = [savedList('a', 'A', [1])];
    const { environment, store } = createTestWatchlistStore(lists);
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getSnapshot();

    environment.changeFromAnotherTab(lists);

    expect(listener).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toBe(before);
  });
});

describe('useWatchlists', () => {
  it('re-renders with new lists and surfaces action results', () => {
    const { store } = createTestWatchlistStore();
    const { result } = renderHook(() => useWatchlists(), { wrapper: watchlistWrapper(store) });

    let outcome: ReturnType<typeof result.current.createList> | undefined;
    act(() => {
      outcome = result.current.createList('Family', monsoon);
    });

    expect(outcome).toEqual({ ok: true, listId: 'list-1' });
    expect(result.current.lists).toEqual([{ id: 'list-1', name: 'Family', entries: [monsoon] }]);
  });

  it('throws a clear error outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => renderHook(() => useWatchlists())).toThrow('inside a WatchlistProvider');
  });
});

describe('browser watchlist environment', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('reads and writes the storage key and reacts only to its storage events', () => {
    const environment = createBrowserWatchlistEnvironment(window);
    const onChange = vi.fn();
    const stop = environment.subscribeToExternalChanges(onChange);

    environment.write('{"version":1,"lists":[]}');
    window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated' }));
    window.dispatchEvent(new StorageEvent('storage', { key: WATCHLISTS_STORAGE_KEY }));
    stop();
    window.dispatchEvent(new StorageEvent('storage', { key: WATCHLISTS_STORAGE_KEY }));

    expect(environment.read()).toBe('{"version":1,"lists":[]}');
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('treats throwing storage as empty and ignores failed writes', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const environment = createBrowserWatchlistEnvironment(window);

    expect(environment.read()).toBeNull();
    expect(() => {
      environment.write('x');
    }).not.toThrow();
  });
});
