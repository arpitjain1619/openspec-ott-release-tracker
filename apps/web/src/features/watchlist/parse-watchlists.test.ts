import { describe, expect, it } from 'vitest';

import { parseWatchlists } from './parse-watchlists';
import { serializeWatchlists, type Watchlist } from './watchlist';

const document = (lists: unknown, version: unknown = 1) => JSON.stringify({ version, lists });
const entries = (count: number) =>
  Array.from({ length: count }, (_value, index) => ({ id: index + 1, title: `R${String(index)}` }));

describe('parseWatchlists', () => {
  it('round-trips valid lists', () => {
    const lists: Watchlist[] = [
      { id: 'a', name: 'Family', entries: [{ id: 3, title: 'Paper Kings' }] },
    ];

    expect(parseWatchlists(serializeWatchlists({ lists })).lists).toEqual(lists);
  });

  it.each([
    ['nothing stored', null],
    ['not JSON', '{oops'],
    ['an unknown version', document([], 2)],
    ['no lists array', JSON.stringify({ version: 1 })],
    ['a bare array', '[]'],
  ])('starts empty for %s', (_case, raw) => {
    expect(parseWatchlists(raw).lists).toEqual([]);
  });

  it('drops invalid lists and duplicate ids or names', () => {
    const raw = document([
      { id: 'a', name: 'Family', entries: [] },
      { id: 'a', name: 'Other', entries: [] },
      { id: 'b', name: 'FAMILY', entries: [] },
      { id: 'c', name: '   ', entries: [] },
      { id: 'd', name: 'x'.repeat(41), entries: [] },
      { id: 7, name: 'Numeric id', entries: [] },
      'not a list',
    ]);

    expect(parseWatchlists(raw).lists.map((list) => list.id)).toEqual(['a']);
  });

  it('drops invalid and duplicate entries', () => {
    const raw = document([
      {
        id: 'a',
        name: 'A',
        entries: [
          { id: 1, title: 'One' },
          { id: 1, title: 'One again' },
          { id: 0, title: 'Zero' },
          { id: 2.5, title: 'Fraction' },
          { id: 3, title: '' },
          { id: 4 },
          null,
        ],
      },
    ]);

    expect(parseWatchlists(raw).lists[0]?.entries).toEqual([{ id: 1, title: 'One' }]);
  });

  it('trims to 5 lists and 10 entries per list', () => {
    const raw = document(
      Array.from({ length: 7 }, (_value, index) => ({
        id: `l${String(index)}`,
        name: `List ${String(index)}`,
        entries: entries(12),
      })),
    );

    const { lists } = parseWatchlists(raw);
    expect(lists).toHaveLength(5);
    expect(lists.every((list) => list.entries.length === 10)).toBe(true);
  });
});
