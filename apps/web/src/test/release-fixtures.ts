import type { ReleaseDetail, ReleaseList, ReleaseSummary } from '@ott/shared';

import { toReleaseList } from '../data-access/release.view-model';

export function releaseSummary(overrides: Partial<ReleaseSummary> = {}): ReleaseSummary {
  return {
    id: 1,
    title: 'Monsoon Letters',
    releaseDate: '2027-03-14',
    posterUrl: 'https://images.example/monsoon.png',
    genres: ['Drama', 'Romance'],
    type: 'movie',
    platform: 'netflix',
    ...overrides,
  };
}

export function releaseDetail(overrides: Partial<ReleaseDetail> = {}): ReleaseDetail {
  return {
    ...releaseSummary(overrides),
    description: 'A postman delivers old letters.',
    ...overrides,
  };
}

export function releaseListDto(count: number, total = count, page = 1): ReleaseList {
  const data = Array.from({ length: count }, (_, index) =>
    releaseSummary({ id: index + 1, title: `Release ${String(index + 1)}` }),
  );
  return { data, meta: { page, pageSize: 20, total } };
}

export function releaseListViewModel(count: number, total = count, page = 1) {
  return toReleaseList(releaseListDto(count, total, page));
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
