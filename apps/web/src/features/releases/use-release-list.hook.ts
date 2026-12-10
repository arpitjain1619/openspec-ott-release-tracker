import { useCallback, useEffect, useState } from 'react';

import { isAbortError } from '../../data-access/api-client';
import type { ReleaseQuery } from '../../data-access/release-query';
import type { ReleaseListViewModel } from '../../data-access/release.view-model';
import { listReleases } from '../../data-access/releases.service';
import { type AsyncState, errorMessage } from './async-state';

export interface ReleaseListResult {
  readonly state: AsyncState<ReleaseListViewModel>;
  readonly retry: () => void;
}

/** Loads the list for `query`; a newer query or unmount aborts the older request. */
export function useReleaseList(query: ReleaseQuery): ReleaseListResult {
  const [state, setState] = useState<AsyncState<ReleaseListViewModel>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    listReleases(query, controller.signal).then(
      (list) => {
        setState(list.total === 0 ? { status: 'empty' } : { status: 'success', data: list });
      },
      (error: unknown) => {
        if (!isAbortError(error)) {
          setState({ status: 'error', message: errorMessage(error) });
        }
      },
    );
    return () => {
      controller.abort();
    };
  }, [query, attempt]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  return { state, retry };
}
