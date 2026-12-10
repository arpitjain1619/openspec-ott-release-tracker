import { SEARCH_MAX_LENGTH } from '@ott/shared';
import { memo, useEffect, useId, useState } from 'react';

import { FOCUS_RING } from '../../ui/focus-ring';
import { SEARCH_DEBOUNCE_MS, useDebouncedValue } from './use-debounced-value.hook';

export interface SearchBoxProps {
  /** The search currently applied (from the URL). */
  readonly value: string;
  readonly onSearch: (value: string) => void;
}

function SearchBoxComponent({ value, onSearch }: SearchBoxProps) {
  const inputId = useId();
  const [input, setInput] = useState(value);
  const [appliedValue, setAppliedValue] = useState(value);
  if (value !== appliedValue) {
    // The URL changed from elsewhere (back button, Clear filters): show it.
    setAppliedValue(value);
    setInput(value);
  }
  const debouncedInput = useDebouncedValue(input, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    // Only emit once typing has settled, so a stale debounced value never
    // overwrites a search that was just cleared from outside.
    const settled = debouncedInput === input ? debouncedInput.trim() : value;
    if (settled !== value) {
      onSearch(settled);
    }
  }, [debouncedInput, input, value, onSearch]);

  return (
    <div className="flex flex-1 flex-col gap-1">
      <label htmlFor={inputId} className="text-xs font-bold uppercase tracking-wider text-muted">
        Search titles
      </label>
      <input
        id={inputId}
        type="search"
        value={input}
        maxLength={SEARCH_MAX_LENGTH}
        onChange={(event) => {
          setInput(event.target.value);
        }}
        className={`rounded border border-placeholder bg-surface px-3 py-2 text-ink hover:border-muted ${FOCUS_RING}`}
      />
    </div>
  );
}

export const SearchBox = memo(SearchBoxComponent);
