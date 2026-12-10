import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toReleaseDetail } from '../data-access/release.view-model';
import { getRelease, listReleases } from '../data-access/releases.service';
import { LocationProbe } from '../test/location-probe';
import { releaseDetail, releaseListViewModel } from '../test/release-fixtures';
import { renderWithWatchlists } from '../test/watchlist-fixtures';
import { AppRoutes } from './app-router';

vi.mock('../data-access/releases.service');

describe('AppRoutes', () => {
  beforeEach(() => {
    vi.mocked(listReleases).mockResolvedValue(releaseListViewModel(3));
    vi.mocked(getRelease).mockResolvedValue(
      toReleaseDetail(releaseDetail({ id: 2, title: 'Release 2' })),
    );
  });

  it('opens a card on the detail page and returns to the same list view', async () => {
    const user = userEvent.setup();
    renderWithWatchlists(
      <MemoryRouter initialEntries={['/?type=show']}>
        <AppRoutes />
        <LocationProbe />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('link', { name: 'Release 2' }));
    // Navigation is a transition: the list stays until the lazy detail chunk loads.
    const backLink = await screen.findByRole('link', { name: '← Back to results' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Release 2' })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/releases/2');

    await user.click(backLink);
    expect(await screen.findByRole('checkbox', { name: 'Show' })).toBeChecked();
    expect(screen.getByTestId('location')).toHaveTextContent('/?type=show');
  });

  it('redirects unknown paths to the list', async () => {
    renderWithWatchlists(
      <MemoryRouter initialEntries={['/nowhere']}>
        <AppRoutes />
        <LocationProbe />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Upcoming releases' })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('opens My lists on its own route', async () => {
    renderWithWatchlists(
      <MemoryRouter initialEntries={['/my-lists']}>
        <AppRoutes />
        <LocationProbe />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { level: 1, name: 'My lists' })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/my-lists$/);
  });
});
