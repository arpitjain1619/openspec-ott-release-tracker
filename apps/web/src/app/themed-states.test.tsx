import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';

import type { ReleaseListViewModel } from '../data-access/release.view-model';
import type { AsyncState } from '../features/releases/async-state';
import { ReleaseGrid } from '../features/releases/release-grid.component';
import { ReleasePoster } from '../features/releases/release-poster.component';
import { expectNoAxeViolations } from '../test/axe';
import { releaseListViewModel } from '../test/release-fixtures';
import { Button } from '../ui/button.component';
import { DARK_THEME_CLASS } from './theme/theme';

// jsdom does not compute colours, so contrast is proven by design-tokens.test.ts.
// These tests prove every state renders accessibly under either root class and
// uses theme tokens instead of fixed colours.
const THEMES = [
  ['light', false],
  ['dark', true],
] as const;

const GRID_STATES: readonly (readonly [string, AsyncState<ReleaseListViewModel>])[] = [
  ['loading', { status: 'loading' }],
  ['empty', { status: 'empty' }],
  ['error', { status: 'error', message: 'Could not load releases.' }],
  ['success', { status: 'success', data: releaseListViewModel(2) }],
];

const FIXED_COLOUR = /\b(?:bg|from|via|to|text)-(?:black|white)\b/;

function applyTheme(isDark: boolean) {
  document.documentElement.classList.toggle(DARK_THEME_CLASS, isDark);
}

function noop() {
  return undefined;
}

describe.each(THEMES)('%s theme', (_name, isDark) => {
  afterEach(() => {
    document.documentElement.classList.remove(DARK_THEME_CLASS);
  });

  it.each(GRID_STATES)(
    'renders the %s grid state accessibly with theme tokens',
    async (_s, state) => {
      applyTheme(isDark);
      const { container } = render(
        <MemoryRouter>
          <ReleaseGrid
            state={state}
            linkState={{ backSearch: '' }}
            onRetry={noop}
            onClearFilters={noop}
          />
        </MemoryRouter>,
      );

      expect(container.innerHTML).not.toMatch(FIXED_COLOUR);
      await expectNoAxeViolations(container);
    },
  );

  it('renders the poster fallback with theme tokens', async () => {
    applyTheme(isDark);
    const { container } = render(<ReleasePoster title="Monsoon Letters" posterUrl={null} />);

    const fallback = screen.getByRole('img', { name: 'No poster available for Monsoon Letters' });
    expect(fallback.className).toContain('from-placeholder-deep');
    expect(fallback.className).toContain('text-placeholder-ink');
    await expectNoAxeViolations(container);
  });

  it('renders primary button text with the on-accent token', () => {
    applyTheme(isDark);
    render(<Button variant="primary">Try again</Button>);

    expect(screen.getByRole('button', { name: 'Try again' }).className).toContain('text-on-accent');
  });
});
