import { MAX_ID_FILTER, type ReleaseDetail, type ReleaseList } from '@ott/shared';

import { getJson } from './api-client';
import { type ReleaseQuery, toReleaseSearchParams } from './release-query';
import {
  type ReleaseDetailViewModel,
  type ReleaseListViewModel,
  toReleaseDetail,
  toReleaseList,
} from './release.view-model';

const RELEASES_PATH = '/releases';

export async function listReleases(
  query: ReleaseQuery,
  signal: AbortSignal,
): Promise<ReleaseListViewModel> {
  const list = await getJson<ReleaseList>(RELEASES_PATH, {
    signal,
    params: toReleaseSearchParams(query),
  });
  return toReleaseList(list);
}

/** Fetches the given releases in one request, soonest first; missing ids are simply absent. */
export async function listReleasesByIds(
  ids: readonly number[],
  signal: AbortSignal,
): Promise<ReleaseListViewModel> {
  if (ids.length === 0 || ids.length > MAX_ID_FILTER) {
    throw new RangeError(`Expected 1 to ${String(MAX_ID_FILTER)} release ids`);
  }
  const params = new URLSearchParams();
  ids.forEach((id) => {
    params.append('id', String(id));
  });
  params.set('pageSize', String(ids.length));
  const list = await getJson<ReleaseList>(RELEASES_PATH, { signal, params });
  return toReleaseList(list);
}

export async function getRelease(
  releaseId: number,
  signal: AbortSignal,
): Promise<ReleaseDetailViewModel> {
  const release = await getJson<ReleaseDetail>(`${RELEASES_PATH}/${String(releaseId)}`, {
    signal,
  });
  return toReleaseDetail(release);
}
