import { useEffect, useRef, useState } from 'react';

import { Button } from '../../ui/button.component';
import { NewListForm } from './new-list-form.component';
import { MAX_LISTS, type Refusal, type Watchlist } from './watchlist';

export interface ListManagerProps {
  /** The list Rename and Delete act on; null shows only "New list". */
  readonly selected: Watchlist | null;
  readonly canCreate: boolean;
  readonly onCreate: (name: string) => Refusal | null;
  readonly onRename: (listId: string, name: string) => Refusal | null;
  readonly onDelete: (listId: string) => void;
}

type Mode = 'idle' | 'creating' | 'renaming' | 'confirming-delete';

/** New list, rename and delete-with-confirmation controls for the My lists page. */
export function ListManager({
  selected,
  canCreate,
  onCreate,
  onRename,
  onDelete,
}: ListManagerProps) {
  const [mode, setMode] = useState<Mode>('idle');
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const shouldFocusDelete = useRef(false);
  const selectedId = selected?.id ?? null;

  useEffect(() => {
    setMode('idle');
  }, [selectedId]);

  useEffect(() => {
    if (mode === 'confirming-delete') cancelDeleteRef.current?.focus();
    if (mode === 'idle' && shouldFocusDelete.current) {
      shouldFocusDelete.current = false;
      deleteRef.current?.focus();
    }
  }, [mode]);

  if (mode === 'creating') {
    return (
      <NewListForm
        submitLabel="Create list"
        onSubmit={(name) => {
          const refusal = onCreate(name);
          if (refusal === null) setMode('idle');
          return refusal;
        }}
        onCancel={() => {
          setMode('idle');
        }}
      />
    );
  }

  if (mode === 'renaming' && selected !== null) {
    return (
      <NewListForm
        submitLabel="Save name"
        initialName={selected.name}
        onSubmit={(name) => {
          const refusal = onRename(selected.id, name);
          if (refusal === null) setMode('idle');
          return refusal;
        }}
        onCancel={() => {
          setMode('idle');
        }}
      />
    );
  }

  if (mode === 'confirming-delete' && selected !== null) {
    return (
      <div role="group" aria-label="Confirm delete" className="flex flex-wrap items-center gap-3">
        <p className="text-sm">Delete {selected.name} and its saved releases?</p>
        <Button
          variant="primary"
          onClick={() => {
            onDelete(selected.id);
          }}
        >
          Delete
        </Button>
        <Button
          ref={cancelDeleteRef}
          onClick={() => {
            shouldFocusDelete.current = true;
            setMode('idle');
          }}
        >
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!canCreate}
          onClick={() => {
            setMode('creating');
          }}
        >
          + New list
        </Button>
        {selected !== null && (
          <>
            <Button
              aria-label={`Rename ${selected.name}`}
              onClick={() => {
                setMode('renaming');
              }}
            >
              Rename
            </Button>
            <Button
              ref={deleteRef}
              aria-label={`Delete ${selected.name}`}
              onClick={() => {
                setMode('confirming-delete');
              }}
            >
              Delete
            </Button>
          </>
        )}
      </div>
      <p role="status" className="min-h-4 text-xs text-muted">
        {canCreate ? '' : `You can have up to ${String(MAX_LISTS)} lists.`}
      </p>
    </div>
  );
}
