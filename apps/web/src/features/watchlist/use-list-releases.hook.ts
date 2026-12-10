import { useCallback, useEffect, useState } from 'react';

import { isAbortError } from '../../data-access/api-client';
import type { ReleaseCardViewModel } from '../../data-access/release.view-model';
import { listReleasesByIds } from '../../data-access/releases.service';
import { errorMessage } from '../releases/async-state';
import type { WatchlistEntry } from './watchlist';

export type ListReleasesState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'success'; readonly releases: readonly ReleaseCardViewModel[] };

interface Loaded {
  readonly requestKey: string;
  readonly listId: string;
  readonly ids: readonly number[];
  readonly result:
    | { readonly ok: true; readonly releases: readonly ReleaseCardViewModel[] }
    | { readonly ok: false; readonly message: string };
}

const KEY_SEPARATOR = '|';

/**
 * Loads the releases saved in one list with a single request. Removing an entry
 * reuses what was loaded; a new list, or an id not loaded yet, fetches again.
 */
export function useListReleases(listId: string | null, entries: readonly WatchlistEntry[]) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  const ids = entries.map((entry) => entry.id);
  const requestKey = listId === null ? null : `${listId}${KEY_SEPARATOR}${ids.join(',')}`;
  const isCovered =
    loaded !== null &&
    loaded.result.ok &&
    loaded.listId === listId &&
    ids.every((id) => loaded.ids.includes(id));
  const fetchKey = ids.length > 0 && !isCovered ? requestKey : null;

  useEffect(() => {
    if (fetchKey === null) return;
    const [keyListId = '', idList = ''] = fetchKey.split(KEY_SEPARATOR);
    const requested = idList.split(',').map(Number);
    const controller = new AbortController();
    const finish = (result: Loaded['result']) => {
      setLoaded({ requestKey: fetchKey, listId: keyListId, ids: requested, result });
    };
    listReleasesByIds(requested, controller.signal).then(
      (list) => {
        finish({ ok: true, releases: list.releases });
      },
      (error: unknown) => {
        if (!isAbortError(error)) finish({ ok: false, message: errorMessage(error) });
      },
    );
    return () => {
      controller.abort();
    };
  }, [fetchKey, attempt]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  return { state: stateOf(ids.length, isCovered, loaded, fetchKey), retry };
}

function stateOf(
  idCount: number,
  isCovered: boolean,
  loaded: Loaded | null,
  fetchKey: string | null,
): ListReleasesState {
  if (idCount === 0) return { status: 'idle' };
  if (isCovered && loaded?.result.ok === true) {
    return { status: 'success', releases: loaded.result.releases };
  }
  if (loaded !== null && !loaded.result.ok && loaded.requestKey === fetchKey) {
    return { status: 'error', message: loaded.result.message };
  }
  return { status: 'loading' };
}
