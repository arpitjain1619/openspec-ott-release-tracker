import type { ReleaseDetail, ReleaseList } from '@ott/shared';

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

export async function getRelease(
  releaseId: number,
  signal: AbortSignal,
): Promise<ReleaseDetailViewModel> {
  const release = await getJson<ReleaseDetail>(`${RELEASES_PATH}/${String(releaseId)}`, {
    signal,
  });
  return toReleaseDetail(release);
}
