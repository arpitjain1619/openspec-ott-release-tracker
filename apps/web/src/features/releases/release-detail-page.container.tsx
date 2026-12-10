import { useLocation, useParams } from 'react-router';

import { useDocumentTitle } from '../../ui/use-document-title.hook';
import type { AsyncState } from './async-state';
import { NOT_FOUND_HEADING, ReleaseDetailView } from './release-detail-view.component';
import { useRelease } from './use-release.hook';

const POSITIVE_INTEGER = /^[1-9]\d*$/;
const LOADING_TITLE = 'Release';

export function parseReleaseId(value: string | undefined): number | null {
  return value !== undefined && POSITIVE_INTEGER.test(value) ? Number(value) : null;
}

/** The list's query string, passed by the card link, so Back restores the list view. */
export function backHrefFrom(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'backSearch' in state) {
    const { backSearch } = state;
    if (typeof backSearch === 'string' && (backSearch === '' || backSearch.startsWith('?'))) {
      return `/${backSearch}`;
    }
  }
  return '/';
}

function pageTitleOf(state: AsyncState<{ readonly title: string }>): string {
  if (state.status === 'success') {
    return state.data.title;
  }
  return state.status === 'not-found' ? NOT_FOUND_HEADING : LOADING_TITLE;
}

/** Smart container for "/releases/:releaseId". */
export function ReleaseDetailPageContainer() {
  const { releaseId } = useParams();
  const { state, retry } = useRelease(parseReleaseId(releaseId));
  const location = useLocation();
  useDocumentTitle(pageTitleOf(state));

  return (
    <ReleaseDetailView state={state} backHref={backHrefFrom(location.state)} onRetry={retry} />
  );
}
