import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listReleases } from '../data-access/releases.service';
import { releaseListViewModel } from '../test/release-fixtures';
import { App } from './app.container';
import { DARK_THEME_CLASS, THEME_STORAGE_KEY } from './theme/theme';

vi.mock('../data-access/releases.service');

describe('App theme', () => {
  beforeEach(() => {
    vi.mocked(listReleases).mockResolvedValue(releaseListViewModel(1));
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove(DARK_THEME_CLASS);
  });

  it('switches the whole page theme from the header and remembers it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Upcoming releases' });

    await user.click(screen.getByText('Dark'));

    expect(document.documentElement).toHaveClass(DARK_THEME_CLASS);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await user.click(screen.getByText('Light'));

    expect(document.documentElement).not.toHaveClass(DARK_THEME_CLASS);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('restores a saved preference on start', async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    render(<App />);

    expect(await screen.findByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(document.documentElement).toHaveClass(DARK_THEME_CLASS);
  });
});
