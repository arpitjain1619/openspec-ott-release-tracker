import { memo } from 'react';

import type { ReleaseListViewModel } from '../../data-access/release.view-model';
import { Button } from '../../ui/button.component';
import type { AsyncState } from './async-state';
import { type DetailLinkState, ReleaseCard } from './release-card.component';
import type { RenderSaveSlot } from './save-slot';

export interface ReleaseGridProps {
  readonly state: AsyncState<ReleaseListViewModel>;
  readonly linkState: DetailLinkState;
  readonly onRetry: () => void;
  readonly onClearFilters: () => void;
  readonly renderSaveSlot?: RenderSaveSlot;
}

export const EMPTY_MESSAGE = 'No upcoming releases match your filters.';
const PLACEHOLDER_COUNT = 10;
const GRID_CLASSES = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5';
const PLACEHOLDER_KEYS = Array.from(
  { length: PLACEHOLDER_COUNT },
  (_, index) => `slot-${String(index)}`,
);

function LoadingGrid() {
  return (
    <ul aria-hidden="true" className={GRID_CLASSES}>
      {PLACEHOLDER_KEYS.map((key) => (
        <li key={key} className="flex flex-col gap-2">
          <div className="aspect-poster w-full animate-pulse rounded-md bg-placeholder" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-placeholder" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-placeholder" />
        </li>
      ))}
    </ul>
  );
}

function ReleaseGridComponent({
  state,
  linkState,
  onRetry,
  onClearFilters,
  renderSaveSlot,
}: ReleaseGridProps) {
  switch (state.status) {
    case 'loading':
    case 'not-found':
      return (
        <div aria-busy="true">
          <p className="sr-only">Loading releases…</p>
          <LoadingGrid />
        </div>
      );
    case 'empty':
      return (
        <div className="flex flex-col items-start gap-4 py-8">
          <p>{EMPTY_MESSAGE}</p>
          <Button variant="primary" onClick={onClearFilters}>
            Clear filters
          </Button>
        </div>
      );
    case 'error':
      return (
        <div role="alert" className="flex flex-col items-start gap-4 py-8">
          <p>{state.message}</p>
          <Button variant="primary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      );
    case 'success':
      return (
        <ul aria-busy="false" className={GRID_CLASSES}>
          {state.data.releases.map((release) => (
            <li key={release.id}>
              <ReleaseCard
                release={release}
                linkState={linkState}
                {...(renderSaveSlot && { saveSlot: renderSaveSlot(release) })}
              />
            </li>
          ))}
        </ul>
      );
  }
}

export const ReleaseGrid = memo(ReleaseGridComponent);
