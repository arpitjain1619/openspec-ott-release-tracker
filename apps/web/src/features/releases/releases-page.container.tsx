import { useCallback, useMemo, useRef } from 'react';
import { useLocation } from 'react-router';

import { useDocumentTitle } from '../../ui/use-document-title.hook';
import type { AsyncState } from './async-state';
import { FilterPanel } from './filter-panel.component';
import { Pagination } from './pagination.component';
import { ReleaseGrid } from './release-grid.component';
import { RELEASES_HEADING, ReleasesPageLayout } from './releases-page.layout';
import { ResultsStatus } from './results-status.component';
import { SearchBox } from './search-box.component';
import { SortSelect } from './sort-select.component';
import { useReleaseList } from './use-release-list.hook';
import { useReleaseListQuery } from './use-release-list-query.hook';
import { SaveMenuContainer } from '../watchlist/save-menu.container';
import type { RenderSaveSlot } from './save-slot';

const renderCardSaveMenu: RenderSaveSlot = (release) => (
  <SaveMenuContainer releaseId={release.id} releaseTitle={release.title} />
);

function totalOf(state: AsyncState<{ readonly total: number }>): number | null {
  if (state.status === 'success') {
    return state.data.total;
  }
  return state.status === 'empty' ? 0 : null;
}

/** Smart container for "/": URL state in, data hook, presentational children out. */
export function ReleasesPageContainer() {
  const { query, updateFilters, setSearch, setSort, goToPage, resetQuery } = useReleaseListQuery();
  const { state, retry } = useReleaseList(query);
  const { search } = useLocation();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useDocumentTitle(RELEASES_HEADING);

  const linkState = useMemo(() => ({ backSearch: search }), [search]);
  const changePage = useCallback(
    (page: number) => {
      goToPage(page);
      headingRef.current?.focus();
    },
    [goToPage],
  );

  return (
    <ReleasesPageLayout
      headingRef={headingRef}
      filters={
        <FilterPanel
          platform={query.platform}
          type={query.type}
          genre={query.genre}
          onChange={updateFilters}
        />
      }
      toolbar={
        <>
          <SearchBox value={query.q} onSearch={setSearch} />
          <SortSelect value={query.sort} onChange={setSort} />
        </>
      }
      status={<ResultsStatus total={totalOf(state)} />}
      results={
        <ReleaseGrid
          state={state}
          linkState={linkState}
          onRetry={retry}
          onClearFilters={resetQuery}
          renderSaveSlot={renderCardSaveMenu}
        />
      }
      pagination={
        state.status === 'success' && (
          <Pagination
            page={state.data.page}
            totalPages={state.data.totalPages}
            onPageChange={changePage}
          />
        )
      }
    />
  );
}
