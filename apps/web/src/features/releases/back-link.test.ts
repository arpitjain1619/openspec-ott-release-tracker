import { describe, expect, it } from 'vitest';

import { listLinkStateFrom } from './back-link';

describe('listLinkStateFrom', () => {
  it('remembers the current list view when on the list', () => {
    expect(listLinkStateFrom('/', '?type=show', null)).toEqual({ backSearch: '?type=show' });
  });

  it('passes on the list view carried by other pages', () => {
    expect(listLinkStateFrom('/releases/4', '', { backSearch: '?q=ice' })).toEqual({
      backSearch: '?q=ice',
    });
  });

  it('falls back to the unfiltered list', () => {
    expect(listLinkStateFrom('/my-lists', '?list=a', { backSearch: 'bad' })).toEqual({
      backSearch: '',
    });
  });
});
