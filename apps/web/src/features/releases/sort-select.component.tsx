import type { SortOption } from '@ott/shared';
import { memo, useId } from 'react';

import { FOCUS_RING } from '../../ui/focus-ring';
import { isSortOption } from './release-list-query';

export const SORT_LABELS: Readonly<Record<SortOption, string>> = {
  releaseDate: 'Release date (soonest)',
  '-releaseDate': 'Release date (latest)',
  title: 'Title (A-Z)',
  '-title': 'Title (Z-A)',
};

export interface SortSelectProps {
  readonly value: SortOption;
  readonly onChange: (value: SortOption) => void;
}

function SortSelectComponent({ value, onChange }: SortSelectProps) {
  const selectId = useId();

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={selectId} className="text-xs font-bold uppercase tracking-wider text-muted">
        Sort by
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => {
          if (isSortOption(event.target.value)) {
            onChange(event.target.value);
          }
        }}
        className={`rounded border border-placeholder bg-surface px-3 py-2 text-ink hover:border-muted ${FOCUS_RING}`}
      >
        {Object.entries(SORT_LABELS).map(([option, label]) => (
          <option key={option} value={option}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

export const SortSelect = memo(SortSelectComponent);
