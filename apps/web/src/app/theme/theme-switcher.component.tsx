import { memo } from 'react';

import { PEER_FOCUS_RING } from '../../ui/focus-ring';
import { THEME_PREFERENCE_LABELS, THEME_PREFERENCES, type ThemePreference } from './theme';

export const THEME_SWITCHER_LEGEND = 'Theme';
const RADIO_GROUP_NAME = 'theme-preference';

export interface ThemeSwitcherProps {
  readonly preference: ThemePreference;
  readonly onChange: (preference: ThemePreference) => void;
}

/**
 * Native radios styled as a segmented control: arrow keys and screen-reader
 * group semantics come from the browser (FR-11, NFR-1).
 */
function ThemeSwitcherComponent({ preference, onChange }: ThemeSwitcherProps) {
  return (
    <fieldset className="w-fit">
      <legend className="sr-only">{THEME_SWITCHER_LEGEND}</legend>
      <div className="flex gap-0.5 rounded-md bg-placeholder p-0.5">
        {THEME_PREFERENCES.map((option) => (
          <label key={option} className="cursor-pointer">
            <input
              type="radio"
              name={RADIO_GROUP_NAME}
              value={option}
              checked={preference === option}
              onChange={() => {
                onChange(option);
              }}
              className="peer sr-only"
            />
            <span
              className={`block rounded px-2.5 py-1 text-xs font-semibold text-muted transition-colors hover:text-ink peer-checked:bg-accent-strong peer-checked:text-on-accent ${PEER_FOCUS_RING}`}
            >
              {THEME_PREFERENCE_LABELS[option]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const ThemeSwitcher = memo(ThemeSwitcherComponent);
