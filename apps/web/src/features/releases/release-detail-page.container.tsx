import { useLocation, useParams } from 'react-router';

import { useDocumentTitle } from '../../ui/use-document-title.hook';
import { SaveMenuContainer } from '../watchlist/save-menu.container';
import type { AsyncState } from './async-state';
import { backHrefFrom } from './back-link';
import { NOT_FOUND_HEADING, ReleaseDetailView } from './release-detail-view.component';
import type { RenderSaveSlot } from './save-slot';
import { useRelease } from './use-release.hook';

const POSITIVE_INTEGER = /^[1-9]\d*$/;
const LOADING_TITLE = 'Release';

const renderDetailSaveMenu: RenderSaveSlot = (release) => (
  <SaveMenuContainer releaseId={release.id} releaseTitle={release.title} variant="labelled" />
);

export { backHrefFrom } from './back-link';

export function parseReleaseId(value: string | undefined): number | null {
  return value !== undefined && POSITIVE_INTEGER.test(value) ? Number(value) : null;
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
    <ReleaseDetailView
      state={state}
      backHref={backHrefFrom(location.state)}
      onRetry={retry}
      renderSaveSlot={renderDetailSaveMenu}
    />
  );
}
