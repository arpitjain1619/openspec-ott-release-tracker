/**
 * Named lists of saved releases, kept in the visitor's browser (FR-12).
 * Every operation is pure: it returns a new state or the reason it refused.
 */
export interface WatchlistEntry {
  readonly id: number;
  readonly title: string;
}

export interface Watchlist {
  readonly id: string;
  readonly name: string;
  readonly entries: readonly WatchlistEntry[];
}

export interface WatchlistsState {
  readonly lists: readonly Watchlist[];
}

export const MAX_LISTS = 5;
export const MAX_ENTRIES_PER_LIST = 10;
export const LIST_NAME_MAX_LENGTH = 40;
export const WATCHLISTS_STORAGE_KEY = 'ott-watchlists';
const STORAGE_VERSION = 1;

export const EMPTY_WATCHLISTS: WatchlistsState = { lists: [] };

export type NameProblem = 'empty' | 'too-long' | 'duplicate';
export type Refusal = NameProblem | 'too-many-lists' | 'list-full' | 'unknown-list';
export type Outcome =
  | { readonly ok: true; readonly state: WatchlistsState }
  | { readonly ok: false; readonly reason: Refusal };

const refuse = (reason: Refusal): Outcome => ({ ok: false, reason });
const accept = (lists: readonly Watchlist[]): Outcome => ({ ok: true, state: { lists } });

const sameName = (first: string, second: string) =>
  first.trim().toLocaleLowerCase() === second.trim().toLocaleLowerCase();

export function validateListName(
  name: string,
  lists: readonly Watchlist[],
  exceptListId?: string,
): NameProblem | null {
  const trimmed = name.trim();
  if (trimmed === '') return 'empty';
  if (trimmed.length > LIST_NAME_MAX_LENGTH) return 'too-long';
  const isTaken = lists.some((list) => list.id !== exceptListId && sameName(list.name, trimmed));
  return isTaken ? 'duplicate' : null;
}

export function createList(
  state: WatchlistsState,
  name: string,
  listId: string,
  firstEntry?: WatchlistEntry,
): Outcome {
  if (state.lists.length >= MAX_LISTS) return refuse('too-many-lists');
  const problem = validateListName(name, state.lists);
  if (problem !== null) return refuse(problem);
  const entries = firstEntry === undefined ? [] : [firstEntry];
  return accept([...state.lists, { id: listId, name: name.trim(), entries }]);
}

function updateList(
  state: WatchlistsState,
  listId: string,
  change: (list: Watchlist) => Watchlist | Refusal,
): Outcome {
  const target = state.lists.find((list) => list.id === listId);
  if (target === undefined) return refuse('unknown-list');
  const updated = change(target);
  if (typeof updated === 'string') return refuse(updated);
  return accept(state.lists.map((list) => (list.id === listId ? updated : list)));
}

export function renameList(state: WatchlistsState, listId: string, name: string): Outcome {
  const problem = validateListName(name, state.lists, listId);
  if (problem !== null) return refuse(problem);
  return updateList(state, listId, (list) => ({ ...list, name: name.trim() }));
}

export function deleteList(state: WatchlistsState, listId: string): Outcome {
  if (!state.lists.some((list) => list.id === listId)) return refuse('unknown-list');
  return accept(state.lists.filter((list) => list.id !== listId));
}

export function addEntry(state: WatchlistsState, listId: string, entry: WatchlistEntry): Outcome {
  return updateList(state, listId, (list) => {
    if (list.entries.some((saved) => saved.id === entry.id)) return list;
    if (list.entries.length >= MAX_ENTRIES_PER_LIST) return 'list-full';
    return { ...list, entries: [...list.entries, entry] };
  });
}

export function removeEntry(state: WatchlistsState, listId: string, releaseId: number): Outcome {
  return updateList(state, listId, (list) => ({
    ...list,
    entries: list.entries.filter((saved) => saved.id !== releaseId),
  }));
}

export function isListFull(list: Watchlist): boolean {
  return list.entries.length >= MAX_ENTRIES_PER_LIST;
}

export function serializeWatchlists(state: WatchlistsState): string {
  return JSON.stringify({ version: STORAGE_VERSION, lists: state.lists });
}
