import {
  DEFAULT_PAGE,
  DEFAULT_SORT,
  type Genre,
  type Platform,
  type ReleaseType,
  type SortOption,
} from '@ott/shared';

/** List state as the UI and the URL see it; names match the API parameters. */
export interface ReleaseQuery {
  readonly platform: readonly Platform[];
  readonly type: readonly ReleaseType[];
  readonly genre: readonly Genre[];
  readonly q: string;
  readonly sort: SortOption;
  readonly page: number;
}

export const DEFAULT_RELEASE_QUERY: ReleaseQuery = {
  platform: [],
  type: [],
  genre: [],
  q: '',
  sort: DEFAULT_SORT,
  page: DEFAULT_PAGE,
};

/** Serialises with repeated keys for lists and omits defaults to keep URLs short. */
export function toReleaseSearchParams(query: ReleaseQuery): URLSearchParams {
  const params = new URLSearchParams();
  query.platform.forEach((value) => {
    params.append('platform', value);
  });
  query.type.forEach((value) => {
    params.append('type', value);
  });
  query.genre.forEach((value) => {
    params.append('genre', value);
  });
  if (query.q !== '') {
    params.set('q', query.q);
  }
  if (query.sort !== DEFAULT_SORT) {
    params.set('sort', query.sort);
  }
  if (query.page !== DEFAULT_PAGE) {
    params.set('page', String(query.page));
  }
  return params;
}
