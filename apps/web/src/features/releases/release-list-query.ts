import {
  DEFAULT_PAGE,
  DEFAULT_SORT,
  GENRES,
  PLATFORMS,
  RELEASE_TYPES,
  SEARCH_MAX_LENGTH,
  SORT_OPTIONS,
  type SortOption,
} from '@ott/shared';

import type { ReleaseQuery } from '../../data-access/release-query';

const POSITIVE_INTEGER = /^[1-9]\d*$/;

function isOneOf<T extends string>(allowed: readonly T[], value: string): value is T {
  return (allowed as readonly string[]).includes(value);
}

function knownValues<T extends string>(allowed: readonly T[], values: readonly string[]): T[] {
  const kept = values.filter((value): value is T => isOneOf(allowed, value));
  return [...new Set(kept)];
}

function parsePage(value: string | null): number {
  if (value === null || !POSITIVE_INTEGER.test(value)) {
    return DEFAULT_PAGE;
  }
  return Number(value);
}

function parseSort(value: string | null): SortOption {
  return value !== null && isOneOf(SORT_OPTIONS, value) ? value : DEFAULT_SORT;
}

function parseSearch(value: string | null): string {
  const trimmed = value?.trim() ?? '';
  return trimmed.length <= SEARCH_MAX_LENGTH ? trimmed : '';
}

/**
 * Reads list state from the URL. Unknown or invalid values are dropped, so a
 * hand-edited URL falls back to defaults instead of triggering an API 400.
 */
export function parseReleaseListQuery(params: URLSearchParams): ReleaseQuery {
  return {
    platform: knownValues(PLATFORMS, params.getAll('platform')),
    type: knownValues(RELEASE_TYPES, params.getAll('type')),
    genre: knownValues(GENRES, params.getAll('genre')),
    q: parseSearch(params.get('q')),
    sort: parseSort(params.get('sort')),
    page: parsePage(params.get('page')),
  };
}

export function isSortOption(value: string): value is SortOption {
  return isOneOf(SORT_OPTIONS, value);
}
