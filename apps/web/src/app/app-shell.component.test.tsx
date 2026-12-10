import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { expectNoAxeViolations } from '../test/axe';
import { AppShell, MAIN_CONTENT_ID } from './app-shell.component';
import { APP_NAME, APP_TAGLINE } from './app.container';

function renderShell() {
  return render(
    <MemoryRouter>
      <AppShell appName={APP_NAME} tagline={APP_TAGLINE}>
        <p>Child content</p>
      </AppShell>
    </MemoryRouter>,
  );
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
});
