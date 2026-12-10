import { useCallback, useEffect, useState } from 'react';

import { isAbortError } from '../../data-access/api-client';
import type { ReleaseDetailViewModel } from '../../data-access/release.view-model';
import { getRelease } from '../../data-access/releases.service';
import { type AsyncState, errorMessage, isNotFound } from './async-state';

export interface ReleaseResult {
  readonly state: AsyncState<ReleaseDetailViewModel>;
  readonly retry: () => void;
}

/** Loads one release. A null id (invalid URL) is not-found without a request. */
export function useRelease(releaseId: number | null): ReleaseResult {
  const [state, setState] = useState<AsyncState<ReleaseDetailViewModel>>(
    releaseId === null ? { status: 'not-found' } : { status: 'loading' },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (releaseId === null) {
      setState({ status: 'not-found' });
      return;
    }
    const controller = new AbortController();
    setState({ status: 'loading' });
    getRelease(releaseId, controller.signal).then(
      (release) => {
        setState({ status: 'success', data: release });
      },
      (error: unknown) => {
        if (isAbortError(error)) {
          return;
        }
        setState(
          isNotFound(error)
            ? { status: 'not-found' }
            : { status: 'error', message: errorMessage(error) },
        );
      },
    );
    return () => {
      controller.abort();
    };
  }, [releaseId, attempt]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  return { state, retry };
}
