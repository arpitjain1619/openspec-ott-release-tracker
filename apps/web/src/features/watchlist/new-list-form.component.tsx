import { useId, useState } from 'react';

import { Button } from '../../ui/button.component';
import { FOCUS_RING } from '../../ui/focus-ring';
import { LIST_NAME_MAX_LENGTH, type Refusal } from './watchlist';
import { REFUSAL_MESSAGES } from './watchlist-messages';

export interface NewListFormProps {
  readonly submitLabel: string;
  readonly initialName?: string;
  /** Returns why the name was refused, or null when it was accepted. */
  readonly onSubmit: (name: string) => Refusal | null;
  readonly onCancel: () => void;
}

/** Inline name field used to create and rename lists. */
export function NewListForm({
  submitLabel,
  initialName = '',
  onSubmit,
  onCancel,
}: NewListFormProps) {
  const [name, setName] = useState(initialName);
  const [problem, setProblem] = useState<Refusal | null>(null);
  const inputId = useId();
  const messageId = useId();

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setProblem(onSubmit(name));
      }}
    >
      <label htmlFor={inputId} className="text-xs font-bold uppercase tracking-wider text-muted">
        List name
      </label>
      <input
        id={inputId}
        value={name}
        maxLength={LIST_NAME_MAX_LENGTH + 1}
        aria-describedby={messageId}
        aria-invalid={problem !== null}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- the visitor just asked for this field
        autoFocus
        onChange={(event) => {
          setName(event.target.value);
        }}
        className={`rounded border border-placeholder bg-surface px-3 py-2 text-sm text-ink ${FOCUS_RING}`}
      />
      <p id={messageId} role="status" className="min-h-4 text-xs text-muted">
        {problem === null ? '' : REFUSAL_MESSAGES[problem]}
      </p>
      <div className="flex gap-2">
        <button
          type="submit"
          className={`rounded bg-accent-strong px-3 py-1.5 text-sm font-semibold text-on-accent ${FOCUS_RING}`}
        >
          {submitLabel}
        </button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
