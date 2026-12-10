import { FOCUS_RING } from '../../ui/focus-ring';

export interface CheckboxGroupProps<T extends string> {
  readonly legend: string;
  readonly options: readonly T[];
  readonly selected: readonly T[];
  readonly labelFor: (option: T) => string;
  readonly onChange: (selected: T[]) => void;
}

/** A labelled fieldset of checkboxes for one multi-select filter. */
export function CheckboxGroup<T extends string>({
  legend,
  options,
  selected,
  labelFor,
  onChange,
}: CheckboxGroupProps<T>) {
  const toggle = (option: T, isChecked: boolean) => {
    onChange(isChecked ? [...selected, option] : selected.filter((value) => value !== option));
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">
        {legend}
      </legend>
      {options.map((option) => (
        <label
          key={option}
          className="flex cursor-pointer items-center gap-2 text-sm hover:text-ink"
        >
          <input
            type="checkbox"
            checked={selected.includes(option)}
            onChange={(event) => {
              toggle(option, event.target.checked);
            }}
            className={`h-4 w-4 accent-accent ${FOCUS_RING}`}
          />
          {labelFor(option)}
        </label>
      ))}
    </fieldset>
  );
}
