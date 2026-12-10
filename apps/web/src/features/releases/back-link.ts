/** Router state that remembers the release list view a visitor came from. */
export interface DetailLinkState {
  readonly backSearch: string;
}

/** The list's query string, carried in router state, so Back restores the list view. */
export function backHrefFrom(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'backSearch' in state) {
    const { backSearch } = state;
    if (typeof backSearch === 'string' && (backSearch === '' || backSearch.startsWith('?'))) {
      return `/${backSearch}`;
    }
  }
  return '/';
}

/** Router state for a link opened from `pathname`+`search`, keeping any list view already carried. */
export function listLinkStateFrom(
  pathname: string,
  search: string,
  state: unknown,
): DetailLinkState {
  if (pathname === '/') return { backSearch: search };
  return { backSearch: backHrefFrom(state).slice(1) };
}
