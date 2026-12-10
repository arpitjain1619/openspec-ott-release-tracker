import { describe, expect, it } from 'vitest';

import {
  addEntry,
  createList,
  deleteList,
  EMPTY_WATCHLISTS,
  type Outcome,
  removeEntry,
  renameList,
  serializeWatchlists,
  validateListName,
  type Watchlist,
  type WatchlistsState,
} from './watchlist';

const entry = (id: number) => ({ id, title: `Release ${String(id)}` });
const list = (id: string, name: string, ids: number[] = []): Watchlist => ({
  id,
  name,
  entries: ids.map(entry),
});
const state = (...lists: Watchlist[]): WatchlistsState => ({ lists });

function stateOf(outcome: Outcome): WatchlistsState {
  if (!outcome.ok) throw new Error(`refused: ${outcome.reason}`);
  return outcome.state;
}

describe('validateListName', () => {
  const lists = [list('a', 'Weekend movies')];

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['x'.repeat(41), 'too-long'],
    ['weekend MOVIES', 'duplicate'],
    ['  Weekend movies  ', 'duplicate'],
  ] as const)('rejects %j as %s', (name, problem) => {
    expect(validateListName(name, lists)).toBe(problem);
  });

  it('accepts a 40-character unique name', () => {
    expect(validateListName('x'.repeat(40), lists)).toBeNull();
  });

  it('lets a list keep its own name when renaming', () => {
    expect(validateListName('WEEKEND movies', lists, 'a')).toBeNull();
  });
});

describe('list operations', () => {
  it('creates an empty list with a trimmed name', () => {
    const next = stateOf(createList(EMPTY_WATCHLISTS, '  Family ', 'f'));

    expect(next.lists).toEqual([{ id: 'f', name: 'Family', entries: [] }]);
  });

  it('creates a list that already holds a release', () => {
    const next = stateOf(createList(EMPTY_WATCHLISTS, 'Family', 'f', entry(7)));

    expect(next.lists[0]?.entries).toEqual([entry(7)]);
  });

  it('refuses a sixth list', () => {
    const five = state(...['a', 'b', 'c', 'd', 'e'].map((id) => list(id, id)));

    expect(createList(five, 'Sixth', 'f')).toEqual({ ok: false, reason: 'too-many-lists' });
  });

  it('refuses an invalid name', () => {
    expect(createList(state(list('a', 'Family')), 'family', 'b')).toEqual({
      ok: false,
      reason: 'duplicate',
    });
  });

  it('renames a list and keeps its releases', () => {
    const next = stateOf(renameList(state(list('a', 'Weekend', [1])), 'a', 'Friday night'));

    expect(next.lists[0]).toEqual(list('a', 'Friday night', [1]));
  });

  it('deletes one list and leaves a shared release in the others', () => {
    const next = stateOf(deleteList(state(list('a', 'A', [1]), list('b', 'B', [1])), 'a'));

    expect(next.lists).toEqual([list('b', 'B', [1])]);
  });

  it.each([
    ['rename', (s: WatchlistsState) => renameList(s, 'zz', 'Name')],
    ['delete', (s: WatchlistsState) => deleteList(s, 'zz')],
    ['add', (s: WatchlistsState) => addEntry(s, 'zz', entry(1))],
  ])('refuses to %s an unknown list', (_name, operation) => {
    expect(operation(state(list('a', 'A')))).toEqual({ ok: false, reason: 'unknown-list' });
  });
});

describe('entry operations', () => {
  it('adds a release once', () => {
    const once = stateOf(addEntry(state(list('a', 'A')), 'a', entry(1)));
    const twice = stateOf(addEntry(once, 'a', entry(1)));

    expect(twice.lists[0]?.entries).toEqual([entry(1)]);
  });

  it('refuses an eleventh release but still allows removing', () => {
    const full = state(list('a', 'A', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));

    expect(addEntry(full, 'a', entry(11))).toEqual({ ok: false, reason: 'list-full' });
    expect(stateOf(removeEntry(full, 'a', 10)).lists[0]?.entries).toHaveLength(9);
  });

  it('removes a release from one list only', () => {
    const next = stateOf(removeEntry(state(list('a', 'A', [1]), list('b', 'B', [1])), 'a', 1));

    expect(next.lists.map((saved) => saved.entries.length)).toEqual([0, 1]);
  });
});

describe('serializeWatchlists', () => {
  it('writes a versioned document', () => {
    expect(JSON.parse(serializeWatchlists(state(list('a', 'A', [1]))))).toEqual({
      version: 1,
      lists: [{ id: 'a', name: 'A', entries: [{ id: 1, title: 'Release 1' }] }],
    });
  });
});
