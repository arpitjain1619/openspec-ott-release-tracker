import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../data-access/api-client';
import { DEFAULT_RELEASE_QUERY } from '../../data-access/release-query';
import { toReleaseDetail } from '../../data-access/release.view-model';
import { getRelease, listReleases } from '../../data-access/releases.service';
import { releaseDetail, releaseListViewModel } from '../../test/release-fixtures';
import { useRelease } from './use-release.hook';
import { useReleaseList } from './use-release-list.hook';

vi.mock('../../data-access/releases.service');

const listMock = vi.mocked(listReleases);
const getMock = vi.mocked(getRelease);

describe('useReleaseList', () => {
  beforeEach(() => {
    listMock.mockReset();
  });

  it('starts loading and then succeeds', async () => {
    listMock.mockResolvedValue(releaseListViewModel(3));

    const { result } = renderHook(() => useReleaseList(DEFAULT_RELEASE_QUERY));

    expect(result.current.state.status).toBe('loading');
    await waitFor(() => {
      expect(result.current.state.status).toBe('success');
    });
  });

  it('reports empty when nothing matches', async () => {
    listMock.mockResolvedValue(releaseListViewModel(0));

    const { result } = renderHook(() => useReleaseList(DEFAULT_RELEASE_QUERY));

    await waitFor(() => {
      expect(result.current.state.status).toBe('empty');
    });
  });

  it('reports errors and retries', async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, 'boom'));
    listMock.mockResolvedValueOnce(releaseListViewModel(2));

    const { result } = renderHook(() => useReleaseList(DEFAULT_RELEASE_QUERY));
    await waitFor(() => {
      expect(result.current.state.status).toBe('error');
    });

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe('success');
    });
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('aborts the previous request when the query changes', async () => {
    listMock.mockResolvedValue(releaseListViewModel(1));
    const { rerender } = renderHook(({ query }) => useReleaseList(query), {
      initialProps: { query: DEFAULT_RELEASE_QUERY },
    });

    rerender({ query: { ...DEFAULT_RELEASE_QUERY, type: ['show'] } });

    const firstSignal = listMock.mock.calls[0]?.[1];
    expect(firstSignal?.aborted).toBe(true);
    await waitFor(() => {
      expect(listMock).toHaveBeenCalledTimes(2);
    });
  });
});

describe('useRelease', () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it('loads one release', async () => {
    getMock.mockResolvedValue(toReleaseDetail(releaseDetail({ id: 12 })));

    const { result } = renderHook(() => useRelease(12));

    expect(result.current.state.status).toBe('loading');
    await waitFor(() => {
      expect(result.current.state.status).toBe('success');
    });
  });

  it('reports not-found for a 404', async () => {
    getMock.mockRejectedValue(new ApiError(404, 'Release 9 was not found.'));

    const { result } = renderHook(() => useRelease(9));

    await waitFor(() => {
      expect(result.current.state.status).toBe('not-found');
    });
  });

  it('reports not-found for a null id without making a request', () => {
    const { result } = renderHook(() => useRelease(null));

    expect(result.current.state.status).toBe('not-found');
    expect(getMock).not.toHaveBeenCalled();
  });

  it('reports other failures as errors', async () => {
    getMock.mockRejectedValue(new ApiError(0, 'Could not reach the releases service.'));

    const { result } = renderHook(() => useRelease(3));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'error',
        message: 'Could not reach the releases service.',
      });
    });
  });
});
