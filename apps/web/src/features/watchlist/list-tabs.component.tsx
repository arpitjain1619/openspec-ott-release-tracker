import { type KeyboardEvent, useRef } from 'react';

import { FOCUS_RING } from '../../ui/focus-ring';
import type { Watchlist } from './watchlist';

export interface ListTabsProps {
  readonly lists: readonly Watchlist[];
  readonly selectedId: string;
  readonly idPrefix: string;
  readonly onSelect: (listId: string) => void;
}

export const tabIdOf = (prefix: string, listId: string) => `${prefix}-tab-${listId}`;
export const panelIdOf = (prefix: string) => `${prefix}-panel`;

/** WAI-ARIA tabs with automatic activation: arrows, Home and End move and select. */
export function ListTabs({ lists, selectedId, idPrefix, onSelect }: ListTabsProps) {
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  const moveTo = (index: number) => {
    const target = lists[(index + lists.length) % lists.length];
    if (target === undefined) return;
    onSelect(target.id);
    tabRefs.current.get(target.id)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: lists.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    moveTo(next);
  };

  return (
    <div role="tablist" aria-label="Your lists" className="flex flex-wrap gap-2">
      {lists.map((list, index) => {
        const isSelected = list.id === selectedId;
        return (
          <button
            key={list.id}
            ref={(element) => {
              if (element === null) tabRefs.current.delete(list.id);
              else tabRefs.current.set(list.id, element);
            }}
            type="button"
            role="tab"
            id={tabIdOf(idPrefix, list.id)}
            aria-selected={isSelected}
            aria-controls={panelIdOf(idPrefix)}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => {
              onSelect(list.id);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, index);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              isSelected
                ? 'bg-accent-strong text-on-accent'
                : 'bg-surface text-ink hover:bg-placeholder'
            } ${FOCUS_RING}`}
          >
            {list.name} ({list.entries.length})
          </button>
        );
      })}
    </div>
  );
}
