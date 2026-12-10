import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, releaseDetail, releaseListDto } from '../test/release-fixtures';
import { DEFAULT_RELEASE_QUERY, toReleaseSearchParams } from './release-query';
import { formatReleaseDate, toReleaseCard } from './release.view-model';
import { getRelease, listReleases, listReleasesByIds } from './releases.service';

const signal = new AbortController().signal;

describe('toReleaseSearchParams', () => {
  it('omits defaults', () => {
    expect(toReleaseSearchParams(DEFAULT_RELEASE_QUERY).toString()).toBe('');
  });

  it('repeats list parameters and keeps non-default values', () => {
    const params = toReleaseSearchParams({
      platform: ['netflix', 'sonyliv'],
      type: ['show'],
      genre: ['Drama', 'Crime'],
      q: 'monsoon',
      sort: '-releaseDate',
      page: 2,
    });

    expect(params.toString()).toBe(
      'platform=netflix&platform=sonyliv&type=show&genre=Drama&genre=Crime&q=monsoon&sort=-releaseDate&page=2',
    );
  });
});

describe('view model mapping', () => {
  it('formats dates as "14 Mar 2027" regardless of the local time zone', () => {
    vi.stubEnv('TZ', 'America/Los_Angeles');

    expect(formatReleaseDate('2027-03-14')).toBe('14 Mar 2027');
    expect(formatReleaseDate('2027-01-01')).toBe('1 Jan 2027');
  });

  it('maps platform and type labels', () => {
    const card = toReleaseCard(releaseDetail({ platform: 'jiohotstar', type: 'documentary' }));

    expect(card.platformLabel).toBe('JioHotstar');
    expect(card.typeLabel).toBe('Documentary');
  });

  it('labels SonyLIV and shows', () => {
    const card = toReleaseCard(releaseDetail({ platform: 'sonyliv', type: 'show' }));

    expect([card.platformLabel, card.typeLabel]).toEqual(['SonyLIV', 'Show']);
  });
});

describe('releases service', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('lists releases with query params and computes total pages', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(releaseListDto(20, 72))));
    vi.stubGlobal('fetch', fetchMock);

    const list = await listReleases({ ...DEFAULT_RELEASE_QUERY, type: ['show'] }, signal);

    expect(fetchMock.mock.calls[0]).toBeDefined();
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toBe(
      'http://api.test/api/v1/releases?type=show',
    );
    expect(list.releases).toHaveLength(20);
    expect(list.totalPages).toBe(4);
    expect(list.releases[0]?.releaseDateLabel).toBe('14 Mar 2027');
  });

  it('gets one release with its description', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse(releaseDetail({ id: 12 })))),
    );

    const release = await getRelease(12, signal);

    expect(release.id).toBe(12);
    expect(release.description).toBe('A postman delivers old letters.');
  });

  it('lists releases by id with one id parameter each and a matching page size', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(releaseListDto(2))));
    vi.stubGlobal('fetch', fetchMock);

    const list = await listReleasesByIds([40, 12], signal);

    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toBe(
      'http://api.test/api/v1/releases?id=40&id=12&pageSize=2',
    );
    expect(list.releases).toHaveLength(2);
  });

  it('refuses an empty or oversized id list without a request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(listReleasesByIds([], signal)).rejects.toThrow(RangeError);
    await expect(
      listReleasesByIds(
        Array.from({ length: 101 }, (_, i) => i + 1),
        signal,
      ),
    ).rejects.toThrow(RangeError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
