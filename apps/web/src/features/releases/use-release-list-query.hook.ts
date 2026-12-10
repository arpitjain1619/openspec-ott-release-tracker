import { DEFAULT_PAGE, type SortOption } from '@ott/shared';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import {
  DEFAULT_RELEASE_QUERY,
  type ReleaseQuery,
  toReleaseSearchParams,
} from '../../data-access/release-query';
import { parseReleaseListQuery } from './release-list-query';

export type ReleaseQueryChanges = Partial<Omit<ReleaseQuery, 'page'>>;

export interface ReleaseListQueryControls {
  readonly query: ReleaseQuery;
  /** Applies filter, search or sort changes and returns to the first page. */
  readonly updateFilters: (changes: ReleaseQueryChanges) => void;
  readonly setSearch: (q: string) => void;
  readonly setSort: (sort: SortOption) => void;
  readonly goToPage: (page: number) => void;
  readonly resetQuery: () => void;
}

/** The URL is the single source of truth for list state (D7). */
export function useReleaseListQuery(): ReleaseListQueryControls {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parseReleaseListQuery(searchParams), [searchParams]);

  const replaceQuery = useCallback(
    (next: ReleaseQuery) => {
      setSearchParams(toReleaseSearchParams(next));
    },
    [setSearchParams],
  );

  const updateFilters = useCallback(
    (changes: ReleaseQueryChanges) => {
      replaceQuery({ ...query, ...changes, page: DEFAULT_PAGE });
    },
    [query, replaceQuery],
  );

  const setSearch = useCallback(
    (q: string) => {
      updateFilters({ q });
    },
    [updateFilters],
  );

  const setSort = useCallback(
    (sort: SortOption) => {
      updateFilters({ sort });
    },
    [updateFilters],
  );

  const goToPage = useCallback(
    (page: number) => {
      replaceQuery({ ...query, page });
    },
    [query, replaceQuery],
  );

  const resetQuery = useCallback(() => {
    replaceQuery(DEFAULT_RELEASE_QUERY);
  }, [replaceQuery]);

  return { query, updateFilters, setSearch, setSort, goToPage, resetQuery };
}
