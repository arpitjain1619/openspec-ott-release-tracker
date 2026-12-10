/**
 * Runtime values for the API's closed vocabularies. Each list is checked at
 * compile time against the generated unions: a misspelled or missing value
 * fails typecheck, so these cannot drift from the API.
 */
import type { components } from './api-types';

type Summary = components['schemas']['ReleaseSummaryResponse'];
type Platform = Summary['platform'];
type ReleaseType = Summary['type'];
type Genre = Summary['genres'][number];
type SortOption = 'releaseDate' | '-releaseDate' | 'title' | '-title';

type Exhaustive<All, Listed extends readonly All[]> = [Exclude<All, Listed[number]>] extends [never]
  ? Listed
  : never;

function listAll<All>() {
  return <const Listed extends readonly All[]>(values: Exhaustive<All, Listed>): Listed => values;
}

export const PLATFORMS = listAll<Platform>()(['netflix', 'jiohotstar', 'sonyliv']);
export const RELEASE_TYPES = listAll<ReleaseType>()(['movie', 'documentary', 'show']);
export const GENRES = listAll<Genre>()([
  'Action',
  'Adventure',
  'Animation',
  'Biography',
  'Comedy',
  'Crime',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Music',
  'Mystery',
  'Reality',
  'Romance',
  'Sci-Fi',
  'Sport',
  'Thriller',
  'War',
]);
export const SORT_OPTIONS = listAll<SortOption>()([
  'releaseDate',
  '-releaseDate',
  'title',
  '-title',
]);

export const DEFAULT_SORT: SortOption = 'releaseDate';
export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const SEARCH_MAX_LENGTH = 100;
/** Most ids accepted by the repeatable `id` filter on GET /releases. */
export const MAX_ID_FILTER = 100;
