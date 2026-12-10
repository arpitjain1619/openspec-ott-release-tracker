import { memo } from 'react';

export interface ResultsStatusProps {
  /** Number of matching releases, or null while loading or after an error. */
  readonly total: number | null;
}

export function describeResultCount(total: number): string {
  if (total === 0) {
    return 'No releases found';
  }
  return `${String(total)} ${total === 1 ? 'release' : 'releases'} found`;
}

/** Polite live region: announces the count once results have loaded (NFR-1). */
function ResultsStatusComponent({ total }: ResultsStatusProps) {
  return (
    <p role="status" aria-live="polite" className="text-sm text-muted">
      {total === null ? '' : describeResultCount(total)}
    </p>
  );
}

export const ResultsStatus = memo(ResultsStatusComponent);
