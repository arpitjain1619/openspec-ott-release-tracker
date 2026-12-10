import { describe, expect, it } from 'vitest';

import { DEFAULT_RELEASE_QUERY, toReleaseSearchParams } from '../../data-access/release-query';
import { parseReleaseListQuery } from './release-list-query';

describe('parseReleaseListQuery', () => {
  it('round-trips a valid query through the URL', () => {
    const url =
      'platform=netflix&platform=sonyliv&type=show&genre=Drama&q=monsoon&sort=title&page=3';

    const query = parseReleaseListQuery(new URLSearchParams(url));

    expect(query).toEqual({
      platform: ['netflix', 'sonyliv'],
      type: ['show'],
      genre: ['Drama'],
      q: 'monsoon',
      sort: 'title',
      page: 3,
    });
    expect(toReleaseSearchParams(query).toString()).toBe(url);
  });

  it('drops invalid values and falls back to defaults', () => {
    const query = parseReleaseListQuery(
      new URLSearchParams('platform=primevideo&type=sports&genre=Cooking&page=abc&sort=popularity'),
    );

    expect(query).toEqual(DEFAULT_RELEASE_QUERY);
  });

  it.each(['0', '-2', '1.5', '01'])('treats page=%s as page 1', (page) => {
    expect(parseReleaseListQuery(new URLSearchParams({ page })).page).toBe(1);
  });

  it('keeps valid values next to invalid ones and removes duplicates', () => {
    const query = parseReleaseListQuery(
      new URLSearchParams('platform=netflix&platform=primevideo&platform=netflix'),
    );

    expect(query.platform).toEqual(['netflix']);
  });

  it('trims search and ignores search longer than 100 characters', () => {
    expect(parseReleaseListQuery(new URLSearchParams({ q: '  ferry ' })).q).toBe('ferry');
    expect(parseReleaseListQuery(new URLSearchParams({ q: 'x'.repeat(101) })).q).toBe('');
  });

  it('omits defaults when serialised', () => {
    expect(toReleaseSearchParams(parseReleaseListQuery(new URLSearchParams())).toString()).toBe('');
  });
});
