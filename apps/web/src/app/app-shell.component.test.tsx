import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { expectNoAxeViolations } from '../test/axe';
import { AppShell, MAIN_CONTENT_ID } from './app-shell.component';
import { APP_NAME, APP_TAGLINE } from './app.container';
import type { ThemePreference } from './theme/theme';

function renderShell() {
  const onThemeChange = vi.fn<(preference: ThemePreference) => void>();
  const view = render(
    <MemoryRouter>
      <AppShell
        appName={APP_NAME}
        tagline={APP_TAGLINE}
        themePreference="system"
        onThemeChange={onThemeChange}
        listCount={2}
      >
        <p>Child content</p>
      </AppShell>
    </MemoryRouter>,
  );
  return { ...view, onThemeChange };
}

describe('AppShell', () => {
  it('renders banner and main landmarks with name, tagline and sample-data note', async () => {
    const { container } = renderShell();

    const banner = screen.getByRole('banner');
    expect(banner).toHaveTextContent(APP_NAME);
    expect(banner).toHaveTextContent(APP_TAGLINE);
    expect(banner).toHaveTextContent('Sample data');
    expect(screen.getByRole('main')).toHaveAttribute('id', MAIN_CONTENT_ID);
    expect(screen.getByRole('main')).toHaveTextContent('Child content');
    await expectNoAxeViolations(container);
  });

  it('reaches the skip link and then the home link with the keyboard', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.tab();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus();

    await user.tab();
    const homeLink = screen.getByRole('link', { name: APP_NAME });
    expect(homeLink).toHaveFocus();
    expect(homeLink).toHaveAttribute('href', '/');
    expect(homeLink.className).toContain('focus-visible:ring-2');
  });

  it('links to My lists from the banner with the number of lists', () => {
    renderShell();

    const link = screen.getByRole('link', { name: 'My lists (2)' });
    expect(screen.getByRole('banner')).toContainElement(link);
    expect(link).toHaveAttribute('href', '/my-lists');
    expect(link.className).toContain('focus-visible:ring-2');
  });

  it('puts the theme switcher in the banner after the home link in tab order', async () => {
    const user = userEvent.setup();
    const { onThemeChange } = renderShell();

    const banner = screen.getByRole('banner');
    expect(banner).toContainElement(screen.getByRole('group', { name: 'Theme' }));
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();

    await user.tab();
    await user.tab();
    expect(screen.getByRole('link', { name: APP_NAME })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'My lists (2)' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('radio', { name: 'System' })).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(onThemeChange).toHaveBeenLastCalledWith('dark');
  });
});
