import { memo } from 'react';
import { Link } from 'react-router';

import type { ReleaseDetailViewModel } from '../../data-access/release.view-model';
import { Button } from '../../ui/button.component';
import { FOCUS_RING } from '../../ui/focus-ring';
import type { AsyncState } from './async-state';
import { ReleaseDetail } from './release-detail.component';
import type { RenderSaveSlot } from './save-slot';

export const NOT_FOUND_HEADING = 'Release not found';

export interface ReleaseDetailViewProps {
  readonly state: AsyncState<ReleaseDetailViewModel>;
  readonly backHref: string;
  readonly onRetry: () => void;
  readonly renderSaveSlot?: RenderSaveSlot;
}

function DetailBody({ state, onRetry, renderSaveSlot }: Omit<ReleaseDetailViewProps, 'backHref'>) {
  switch (state.status) {
    case 'loading':
    case 'empty':
      return (
        <div aria-busy="true" className="flex flex-col gap-4 md:flex-row">
          <p className="sr-only">Loading release…</p>
          <div className="aspect-poster w-full max-w-xs animate-pulse rounded bg-placeholder" />
          <div className="h-8 w-2/3 animate-pulse rounded bg-placeholder" />
        </div>
      );
    case 'not-found':
      return (
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">{NOT_FOUND_HEADING}</h1>
          <p className="text-muted">It may have been released already or the link is wrong.</p>
        </div>
      );
    case 'error':
      return (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p>{state.message}</p>
          <Button variant="primary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      );
    case 'success':
      return (
        <ReleaseDetail
          release={state.data}
          {...(renderSaveSlot && { saveSlot: renderSaveSlot(state.data) })}
        />
      );
  }
}

function ReleaseDetailViewComponent({
  state,
  backHref,
  onRetry,
  renderSaveSlot,
}: ReleaseDetailViewProps) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        to={backHref}
        className={`w-fit rounded text-sm font-semibold text-ink underline-offset-4 hover:underline ${FOCUS_RING}`}
      >
        ← Back to results
      </Link>
      <DetailBody state={state} onRetry={onRetry} {...(renderSaveSlot && { renderSaveSlot })} />
    </div>
  );
}

export const ReleaseDetailView = memo(ReleaseDetailViewComponent);
