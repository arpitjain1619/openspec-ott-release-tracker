import { memo, type ReactNode } from 'react';
import { Link } from 'react-router';

import { FOCUS_RING } from '../ui/focus-ring';
import type { DetailLinkState } from '../features/releases/back-link';
import type { ThemePreference } from './theme/theme';
import { ThemeSwitcher } from './theme/theme-switcher.component';

export const MAIN_CONTENT_ID = 'main-content';

export interface AppShellProps {
  readonly appName: string;
  readonly tagline: string;
  readonly themePreference: ThemePreference;
  readonly onThemeChange: (preference: ThemePreference) => void;
  /** Number of saved lists, shown in the header link. */
  readonly listCount: number;
  /** The release list view to return to from My lists. */
  readonly listsLinkState?: DetailLinkState;
  readonly children?: ReactNode;
}

function AppShellComponent({
  appName,
  tagline,
  themePreference,
  onThemeChange,
  listCount,
  listsLinkState,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      <a
        href={`#${MAIN_CONTENT_ID}`}
        className={`sr-only rounded bg-surface px-4 py-2 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 ${FOCUS_RING}`}
      >
        Skip to main content
      </a>
      <header className="bg-gradient-to-b from-chrome to-canvas">
        <div className="mx-auto flex max-w-page flex-col gap-1 px-4 py-5 sm:flex-row sm:items-baseline sm:gap-4 md:px-8">
          {/* Bold red app name is large text, so the 3:1 large-text contrast applies. */}
          <Link
            to="/"
            className={`rounded text-xl font-black uppercase tracking-tight text-accent md:text-2xl ${FOCUS_RING}`}
          >
            {appName}
          </Link>
          <p className="text-sm text-muted md:text-base">{tagline}</p>
          <p className="w-fit rounded bg-surface px-2 py-0.5 text-xs font-medium text-muted sm:ml-auto">
            Sample data: titles and dates are fictional
          </p>
          <Link
            to="/my-lists"
            state={listsLinkState}
            className={`w-fit shrink-0 rounded text-sm font-semibold text-ink underline-offset-4 hover:underline ${FOCUS_RING}`}
          >
            My lists ({listCount})
          </Link>
          {/* Own line below sm (the header is a column there), end of the row from sm up. */}
          <div className="mt-2 shrink-0 sm:mt-0">
            <ThemeSwitcher preference={themePreference} onChange={onThemeChange} />
          </div>
        </div>
      </header>
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="mx-auto max-w-page px-4 py-6 md:px-8">
        {children}
      </main>
    </div>
  );
}

export const AppShell = memo(AppShellComponent);
