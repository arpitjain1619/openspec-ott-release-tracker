import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { FOCUS_RING } from '../../ui/focus-ring';
import { BookmarkIcon } from './bookmark-icon.component';
import { NewListForm } from './new-list-form.component';
import { MAX_LISTS, type Refusal } from './watchlist';
import { REFUSAL_MESSAGES } from './watchlist-messages';

export interface SaveMenuListOption {
  readonly id: string;
  readonly name: string;
  readonly isChecked: boolean;
  readonly isFull: boolean;
}

export type SaveMenuVariant = 'icon' | 'labelled';

export interface SaveMenuProps {
  readonly releaseTitle: string;
  readonly lists: readonly SaveMenuListOption[];
  readonly canCreate: boolean;
  /** `icon` floats over a card poster; `labelled` sits on the detail page. */
  readonly variant?: SaveMenuVariant;
  /** Each handler returns why the change was refused, or null when it was applied. */
  readonly onToggle: (listId: string, isChecked: boolean) => Refusal | null;
  readonly onCreate: (name: string) => Refusal | null;
}

const FOCUSABLE = 'a, button, input, select, textarea, [tabindex]';

function savedLabel(count: number): string {
  if (count === 0) return 'Save to list';
  return count === 1 ? 'Saved to 1 list' : `Saved to ${String(count)} lists`;
}

/** Disclosure button plus a checklist of the visitor's lists (design D4). */
export function SaveMenu({
  releaseTitle,
  lists,
  canCreate,
  variant = 'icon',
  onToggle,
  onCreate,
}: SaveMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const savedCount = lists.filter((list) => list.isChecked).length;

  const close = useCallback((shouldReturnFocus: boolean) => {
    setIsOpen(false);
    setIsCreating(false);
    setMessage('');
    if (shouldReturnFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const first = panelRef.current?.querySelector<HTMLElement>('input:not(:disabled), button');
    first?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    // `click` runs after the browser's own focus change, so returning focus sticks.
    const onClickOutside = (event: MouseEvent) => {
      const target = event.target;
      // Use the path recorded when the click started: a control inside the menu
      // (e.g. "New list") may already be unmounted by the time this runs.
      const root = rootRef.current;
      if (!(target instanceof Element) || (root !== null && event.composedPath().includes(root))) {
        return;
      }
      // Hand focus back only when the click did not land on another control.
      close(target.closest(FOCUSABLE) === null);
    };
    const root = rootRef.current;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close(true);
    };
    // Tabbing out of the menu closes it without moving focus back.
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && root?.contains(next) !== true) close(false);
    };
    document.addEventListener('click', onClickOutside);
    root?.addEventListener('keydown', onKeyDown);
    root?.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('click', onClickOutside);
      root?.removeEventListener('keydown', onKeyDown);
      root?.removeEventListener('focusout', onFocusOut);
    };
  }, [isOpen, close]);

  const buttonClasses =
    variant === 'icon'
      ? 'flex h-9 w-9 items-center justify-center rounded-full bg-chrome/80 text-ink shadow hover:bg-chrome'
      : 'flex items-center gap-2 rounded bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-placeholder';
  const panelPosition = variant === 'icon' ? 'right-0' : 'left-0';

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        // The labelled name starts with its visible text (WCAG 2.5.3 label in name).
        aria-label={
          variant === 'icon'
            ? `Save ${releaseTitle} to a list`
            : `${savedLabel(savedCount)}, ${releaseTitle}`
        }
        onClick={() => {
          if (isOpen) close(false);
          else setIsOpen(true);
        }}
        className={`${buttonClasses} ${FOCUS_RING}`}
      >
        <BookmarkIcon isFilled={savedCount > 0} />
        {variant === 'labelled' && <span>{savedLabel(savedCount)}</span>}
      </button>
      <div
        ref={panelRef}
        id={panelId}
        hidden={!isOpen}
        className={`absolute top-full z-20 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-md border border-placeholder bg-surface p-3 text-ink shadow-xl shadow-black/40 ${panelPosition}`}
      >
        {isOpen && (
          <>
            {lists.length === 0 ? (
              <p className="mb-2 text-sm text-muted">You have no lists yet.</p>
            ) : (
              <fieldset className="mb-2">
                <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">
                  Save to list
                </legend>
                <ul className="flex flex-col gap-1">
                  {lists.map((list) => (
                    <li key={list.id}>
                      <label className="flex items-center gap-2 rounded px-1 py-1 text-sm has-[:disabled]:text-muted">
                        <input
                          type="checkbox"
                          checked={list.isChecked}
                          disabled={list.isFull && !list.isChecked}
                          onChange={(event) => {
                            const refusal = onToggle(list.id, event.target.checked);
                            setMessage(refusal === null ? '' : REFUSAL_MESSAGES[refusal]);
                          }}
                          className={`h-4 w-4 accent-accent ${FOCUS_RING}`}
                        />
                        <span>
                          {list.name}
                          {list.isFull && !list.isChecked ? ' (full)' : ''}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )}
            {isCreating ? (
              <NewListForm
                submitLabel="Create"
                onSubmit={(name) => {
                  const refusal = onCreate(name);
                  if (refusal === null) {
                    setIsCreating(false);
                    setMessage('');
                  }
                  return refusal;
                }}
                onCancel={() => {
                  setIsCreating(false);
                }}
              />
            ) : (
              <button
                type="button"
                disabled={!canCreate}
                onClick={() => {
                  setIsCreating(true);
                }}
                className={`rounded px-1 py-1 text-sm font-semibold text-ink underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline ${FOCUS_RING}`}
              >
                + New list
              </button>
            )}
            <p role="status" className="mt-1 min-h-4 text-xs text-muted">
              {canCreate ? message : `You can have up to ${String(MAX_LISTS)} lists.`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
