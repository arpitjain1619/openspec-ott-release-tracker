import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../data-access/api-client';
import { DEFAULT_RELEASE_QUERY } from '../../data-access/release-query';
import { listReleases } from '../../data-access/releases.service';
import { expectNoAxeViolations } from '../../test/axe';
import { LocationProbe } from '../../test/location-probe';
import { releaseListViewModel } from '../../test/release-fixtures';
import { renderWithWatchlists, savedList } from '../../test/watchlist-fixtures';
import type { Watchlist } from '../watchlist/watchlist';
import { EMPTY_MESSAGE } from './release-grid.component';
import { ReleasesPageContainer } from './releases-page.container';
import { SEARCH_DEBOUNCE_MS } from './use-debounced-value.hook';

vi.mock('../../data-access/releases.service');
const listMock = vi.mocked(listReleases);

function renderPage(url = '/', lists: Watchlist[] = []) {
  return renderWithWatchlists(
    <MemoryRouter initialEntries={[url]}>
      <ReleasesPageContainer />
      <LocationProbe />
    </MemoryRouter>,
    lists,
  );
}

const lastQuery = () => listMock.mock.lastCall?.[0];

describe('ReleasesPageContainer', () => {
  beforeEach(() => {
    listMock.mockReset();
    listMock.mockResolvedValue(releaseListViewModel(20, 72));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads the first page and shows cards, count and pagination', async () => {
    const { container } = renderPage();

    expect(screen.getByText('Loading releases…')).toBeInTheDocument();
    expect(await screen.findByText('72 releases found')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(20);
    expect(screen.getByText('Page 1 of 4')).toBeInTheDocument();
    expect(lastQuery()).toEqual(DEFAULT_RELEASE_QUERY);
    await waitFor(() => {
      expect(document.title).toBe('Upcoming releases · OTT Release Tracker');
    });
    await expectNoAxeViolations(container);
  });

  it('updates the URL and the request when a filter changes', async () => {
    const user = userEvent.setup();
    renderPage('/?page=2');
    await screen.findByText('72 releases found');

    await user.click(screen.getByRole('checkbox', { name: 'Netflix' }));

    expect(screen.getByTestId('location')).toHaveTextContent('/?platform=netflix');
    await waitFor(() => {
      expect(lastQuery()).toMatchObject({ platform: ['netflix'], page: 1 });
    });
  });

  it('restores the controls from the URL on reload', async () => {
    renderPage('/?type=show&genre=Drama&sort=-releaseDate&page=2');

    expect(screen.getByRole('checkbox', { name: 'Show' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Drama' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('-releaseDate');
    await waitFor(() => {
      expect(lastQuery()).toMatchObject({
        type: ['show'],
        genre: ['Drama'],
        sort: '-releaseDate',
        page: 2,
      });
    });
  });

  it('ignores invalid URL params instead of sending them', async () => {
    renderPage('/?platform=primevideo&page=abc&sort=popularity');

    await screen.findByText('72 releases found');
    expect(lastQuery()).toEqual(DEFAULT_RELEASE_QUERY);
  });

  it('shows the empty state and clears filters', async () => {
    const user = userEvent.setup();
    listMock.mockResolvedValue(releaseListViewModel(0));
    renderPage('/?genre=War');

    await user.click(await screen.findByRole('button', { name: 'Clear filters' }));

    expect(screen.getByText(EMPTY_MESSAGE)).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('shows the error state and retries', async () => {
    const user = userEvent.setup();
    listMock.mockRejectedValueOnce(new ApiError(500, 'boom'));
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('72 releases found')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('sends one request for a debounced search', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPage();
    await screen.findByText('72 releases found');
    listMock.mockClear();

    await user.type(screen.getByRole('searchbox', { name: 'Search titles' }), 'monsoon');
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(listMock).toHaveBeenCalledOnce();
    });
    expect(lastQuery()).toMatchObject({ q: 'monsoon', page: 1 });
  });

  it('moves focus to the results heading when paging', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('72 releases found');

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByRole('heading', { name: 'Upcoming releases' })).toHaveFocus();
    expect(screen.getByTestId('location')).toHaveTextContent('/?page=2');
  });

  it('saves from a card without navigating, after the card link in Tab order', async () => {
    const user = userEvent.setup();
    const { store, container } = renderPage('/', [savedList('w', 'Weekend')]);
    await screen.findByText('72 releases found');
    const link = screen.getByRole('link', { name: 'Release 1' });
    const save = screen.getByRole('button', { name: 'Save Release 1 to a list' });

    link.focus();
    await user.tab();
    expect(save).toHaveFocus();
    await user.click(save);
    await user.click(screen.getByRole('checkbox', { name: 'Weekend' }));

    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
    expect(store.getSnapshot().lists[0]?.entries).toEqual([{ id: 1, title: 'Release 1' }]);
    await expectNoAxeViolations(container);
  });
});
