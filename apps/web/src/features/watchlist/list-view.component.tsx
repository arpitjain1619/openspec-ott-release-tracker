import { type RefObject, useEffect, useRef } from 'react';
import { Link } from 'react-router';

import { Button } from '../../ui/button.component';
import { FOCUS_RING } from '../../ui/focus-ring';
import type { ListRow } from './list-rows';

export type ListViewState =
  | { readonly status: 'empty' }
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'success'; readonly rows: readonly ListRow[] };

export interface ListViewProps {
  readonly listName: string;
  readonly state: ListViewState;
  /** Receives focus when the last row is removed. */
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
  readonly onRemove: (releaseId: number) => void;
  readonly onRetry: () => void;
}

const ROW_CLASSES =
  'flex flex-col gap-1 rounded-md bg-surface p-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-4';

function RowDetails({ row }: { readonly row: ListRow }) {
  if (!row.isListed) {
    return (
      <div className="min-w-0">
        <p className="truncate font-semibold">{row.title}</p>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">No longer listed</p>
      </div>
    );
  }
  return (
    <div className="min-w-0">
      <Link
        to={`/releases/${String(row.id)}`}
        className={`block truncate rounded font-semibold hover:underline ${FOCUS_RING}`}
      >
        {row.title}
      </Link>
      <p className="text-sm text-muted">
        {row.platformLabel} · <time dateTime={row.releaseDate}>{row.releaseDateLabel}</time>
      </p>
    </div>
  );
}

function Rows({
  listName,
  rows,
  headingRef,
  onRemove,
}: Omit<ListViewProps, 'state' | 'onRetry'> & { readonly rows: readonly ListRow[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const focusIndex = useRef<number | null>(null);

  useEffect(() => {
    if (focusIndex.current === null) return;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-remove]');
    const next = buttons?.[Math.min(focusIndex.current, buttons.length - 1)];
    focusIndex.current = null;
    if (next === undefined) headingRef.current?.focus();
    else next.focus();
  }, [rows, headingRef]);

  return (
    <ul ref={listRef} className="flex flex-col gap-2">
      {rows.map((row, index) => (
        <li key={row.id} className={ROW_CLASSES}>
          <RowDetails row={row} />
          <p className="text-sm font-semibold text-ink">{row.isListed ? row.countdown : ''}</p>
          <Button
            data-remove=""
            aria-label={`Remove ${row.title} from ${listName}`}
            onClick={() => {
              onRemove(row.id);
              // The last removal swaps the rows for the empty state, so focus the
              // heading now; otherwise focus the next row once it has re-rendered.
              if (rows.length === 1) headingRef.current?.focus();
              else focusIndex.current = index;
            }}
          >
            Remove
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function ListView({ listName, state, headingRef, onRemove, onRetry }: ListViewProps) {
  switch (state.status) {
    case 'empty':
      return (
        <div className="flex flex-col items-start gap-2 py-4">
          <p>This list is empty. Use the bookmark on any release to save it here.</p>
          <Link
            to="/"
            className={`rounded font-semibold underline underline-offset-4 ${FOCUS_RING}`}
          >
            Browse upcoming releases
          </Link>
        </div>
      );
    case 'loading':
      return (
        <div aria-busy="true" className="flex flex-col gap-2">
          <p role="status" className="sr-only">
            Loading saved releases…
          </p>
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-16 animate-pulse rounded-md bg-placeholder" />
          ))}
        </div>
      );
    case 'error':
      return (
        <div role="alert" className="flex flex-col items-start gap-4 py-4">
          <p>{state.message}</p>
          <Button variant="primary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      );
    case 'success':
      return (
        <Rows listName={listName} rows={state.rows} headingRef={headingRef} onRemove={onRemove} />
      );
  }
}
