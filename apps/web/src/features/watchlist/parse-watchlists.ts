import {
  EMPTY_WATCHLISTS,
  LIST_NAME_MAX_LENGTH,
  MAX_ENTRIES_PER_LIST,
  MAX_LISTS,
  type Watchlist,
  type WatchlistEntry,
  type WatchlistsState,
} from './watchlist';

const SUPPORTED_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseEntries(value: unknown): WatchlistEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: WatchlistEntry[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const { id, title } = item;
    const isValid =
      typeof id === 'number' && Number.isInteger(id) && id >= 1 && typeof title === 'string';
    if (isValid && title.trim() !== '' && !entries.some((entry) => entry.id === id)) {
      entries.push({ id, title });
    }
  }
  return entries.slice(0, MAX_ENTRIES_PER_LIST);
}

function parseList(value: unknown, accepted: readonly Watchlist[]): Watchlist | null {
  if (!isRecord(value)) return null;
  const { id, name, entries } = value;
  if (typeof id !== 'string' || id === '' || typeof name !== 'string') return null;
  const trimmed = name.trim();
  if (trimmed === '' || trimmed.length > LIST_NAME_MAX_LENGTH) return null;
  const isDuplicate = accepted.some(
    (list) => list.id === id || list.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase(),
  );
  return isDuplicate ? null : { id, name: trimmed, entries: parseEntries(entries) };
}

function readJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    // Corrupted storage is expected input, not an error: start with no lists.
    return null;
  }
}

/** Keeps every valid list and entry within the limits; anything else is dropped. */
export function parseWatchlists(raw: string | null): WatchlistsState {
  const data = raw === null ? null : readJson(raw);
  if (!isRecord(data) || data.version !== SUPPORTED_VERSION || !Array.isArray(data.lists)) {
    return EMPTY_WATCHLISTS;
  }
  const lists: Watchlist[] = [];
  for (const item of data.lists) {
    const list = parseList(item, lists);
    if (list !== null && lists.length < MAX_LISTS) lists.push(list);
  }
  return { lists };
}
