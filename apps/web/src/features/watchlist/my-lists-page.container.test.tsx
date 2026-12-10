import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../data-access/api-client';
import { toReleaseList } from '../../data-access/release.view-model';
import { listReleasesByIds } from '../../data-access/releases.service';
import { expectNoAxeViolations } from '../../test/axe';
import { LocationProbe } from '../../test/location-probe';
import { releaseSummary } from '../../test/release-fixtures';
import { renderWithWatchlists, savedList } from '../../test/watchlist-fixtures';
import { MyListsPageContainer } from './my-lists-page.container';
import type { Watchlist } from './watchlist';

vi.mock('../../data-access/releases.service');
const byIdsMock = vi.mocked(listReleasesByIds);

const TODAY = new Date(Date.UTC(2026, 11, 10, 9));
const SOON = releaseSummary({ id: 1, title: 'Monsoon Letters', releaseDate: '2026-12-13' });
const LATER = releaseSummary({ id: 2, title: 'Black Ice', releaseDate: '2027-03-14' });

function apiReturns(...releases: ReturnType<typeof releaseSummary>[]) {
  byIdsMock.mockResolvedValue(
    toReleaseList({ data: releases, meta: { page: 1, pageSize: 20, total: releases.length } }),
  );
}

function renderPage(lists: Watchlist[], url = '/my-lists', state?: unknown) {
  const [pathname = url, query] = url.split('?');
  const search = query === undefined ? '' : `?${query}`;
  return renderWithWatchlists(
    <MemoryRouter initialEntries={[{ pathname, search, state }]}>
      <MyListsPageContainer />
      <LocationProbe />
    </MemoryRouter>,
    lists,
  );
}

const location = () => screen.getByTestId('location').textContent;
const rowTitles = () =>
  screen.getAllByRole('listitem').map((item) => item.querySelector('a, p')?.textContent);

describe('MyListsPageContainer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TODAY);
    byIdsMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the selected list soonest first with countdowns, then unlisted releases', async () => {
    apiReturns(SOON, LATER);
    const { container } = renderPage([savedList('w', 'Weekend', [2, 99, 1])]);

    expect(screen.getByText('Loading saved releases…')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Monsoon Letters' })).toBeInTheDocument();

    expect(rowTitles()).toEqual(['Monsoon Letters', 'Black Ice', 'Release 99']);
    expect(screen.getByText('in 3 days')).toBeInTheDocument();
    expect(screen.getByText('in 94 days')).toBeInTheDocument();
    const [, , unlisted] = screen.getAllByRole('listitem');
    if (unlisted === undefined) throw new Error('missing unlisted row');
    expect(unlisted).toHaveTextContent('No longer listed');
    expect(within(unlisted).queryByRole('link')).not.toBeInTheDocument();
    expect(byIdsMock).toHaveBeenCalledOnce();
    expect(byIdsMock.mock.calls[0]?.[0]).toEqual([2, 99, 1]);
    expect(location()).toBe('/my-lists?list=w');
    await waitFor(() => {
      expect(document.title).toBe('My lists · OTT Release Tracker');
    });
    await expectNoAxeViolations(container);
  });

  it('switches lists with the keyboard and keeps the selection in the URL', async () => {
    apiReturns(SOON);
    const user = userEvent.setup();
    renderPage([savedList('w', 'Weekend', [1]), savedList('f', 'Family', [1])]);
    await screen.findByRole('link', { name: 'Monsoon Letters' });

    screen.getByRole('tab', { name: 'Weekend (1)' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Family (1)' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Family (1)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(location()).toBe('/my-lists?list=f');
    expect(screen.getByRole('tabpanel', { name: 'Family (1)' })).toBeInTheDocument();

    await user.keyboard('{End}{Home}');
    expect(screen.getByRole('tab', { name: 'Weekend (1)' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(location()).toBe('/my-lists?list=f');
    await user.click(screen.getByRole('tab', { name: 'Weekend (1)' }));
    expect(location()).toBe('/my-lists?list=w');
  });

  it('falls back to the first list for an unknown id', async () => {
    apiReturns(SOON);
    renderPage([savedList('w', 'Weekend', [1])], '/my-lists?list=gone');

    await waitFor(() => {
      expect(location()).toBe('/my-lists?list=w');
    });
  });

  it('removes a row from that list only and moves focus to the next remove button', async () => {
    apiReturns(SOON, LATER);
    const user = userEvent.setup();
    const { store } = renderPage([
      savedList('w', 'Weekend', [1, 2]),
      savedList('f', 'Family', [1]),
    ]);
    await screen.findByRole('link', { name: 'Monsoon Letters' });

    await user.click(screen.getByRole('button', { name: 'Remove Monsoon Letters from Weekend' }));

    expect(screen.getByRole('button', { name: 'Remove Black Ice from Weekend' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Remove Black Ice from Weekend' }));
    expect(screen.getByRole('heading', { name: 'Weekend' })).toHaveFocus();
    expect(screen.getByText(/This list is empty/)).toBeInTheDocument();
    expect(store.getSnapshot().lists.map((list) => list.entries.length)).toEqual([0, 1]);
    expect(byIdsMock).toHaveBeenCalledOnce();
  });

  it('links back to the release list', () => {
    renderPage([]);

    const back = screen.getByRole('link', { name: '← Back to releases' });
    expect(back).toHaveAttribute('href', '/');
    expect(back.className).toContain('focus-visible:ring-2');
  });

  it('links back to the list view it was opened from, even after switching lists', async () => {
    const user = userEvent.setup();
    renderPage([savedList('w', 'Weekend'), savedList('f', 'Family')], '/my-lists', {
      backSearch: '?type=show&page=2',
    });
    const back = () => screen.getByRole('link', { name: '← Back to releases' });

    await waitFor(() => {
      expect(location()).toBe('/my-lists?list=w');
    });
    expect(back()).toHaveAttribute('href', '/?type=show&page=2');
    await user.click(screen.getByRole('tab', { name: 'Family (0)' }));

    expect(location()).toBe('/my-lists?list=f');
    expect(back()).toHaveAttribute('href', '/?type=show&page=2');
  });

  it('shows the empty list state without a request', () => {
    renderPage([savedList('w', 'Weekend')]);

    expect(screen.getByText(/This list is empty/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse upcoming releases' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(byIdsMock).not.toHaveBeenCalled();
  });

  it('explains lists and creates the first one when there are none', async () => {
    const user = userEvent.setup();
    const { store, container } = renderPage([]);

    expect(screen.getByText(/Lists let you group upcoming releases/)).toBeInTheDocument();
    expect(byIdsMock).not.toHaveBeenCalled();
    await expectNoAxeViolations(container);
    await user.click(screen.getByRole('button', { name: '+ New list' }));
    await user.type(screen.getByRole('textbox', { name: 'List name' }), 'Weekend{Enter}');

    expect(store.getSnapshot().lists.map((list) => list.name)).toEqual(['Weekend']);
    expect(screen.getByRole('tab', { name: 'Weekend (0)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(location()).toBe('/my-lists?list=list-1');
  });

  it('shows an error with Try again and keeps the saved data', async () => {
    byIdsMock.mockRejectedValueOnce(new ApiError(0, 'Cannot reach the release service.'));
    apiReturns(SOON);
    const user = userEvent.setup();
    const { store } = renderPage([savedList('w', 'Weekend', [1])]);

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the release service.');
    expect(store.getSnapshot().lists[0]?.entries).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: 'Monsoon Letters' })).toBeInTheDocument();
    expect(byIdsMock).toHaveBeenCalledTimes(2);
  });

  it('renames a list and rejects a duplicate name', async () => {
    const user = userEvent.setup();
    const { store } = renderPage([savedList('w', 'Weekend'), savedList('f', 'Family')]);

    await user.click(screen.getByRole('button', { name: 'Rename Weekend' }));
    const input = screen.getByRole('textbox', { name: 'List name' });
    await user.clear(input);
    await user.type(input, 'family{Enter}');
    expect(screen.getByText('You already have a list with that name.')).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'Friday night{Enter}');
    expect(store.getSnapshot().lists[0]?.name).toBe('Friday night');
    expect(screen.getByRole('heading', { name: 'Friday night' })).toBeInTheDocument();
  });

  it('asks before deleting, then selects the next list', async () => {
    const user = userEvent.setup();
    const { store } = renderPage([savedList('w', 'Weekend'), savedList('f', 'Family')]);

    await user.click(screen.getByRole('button', { name: 'Delete Weekend' }));
    expect(screen.getByText('Delete Weekend and its saved releases?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(store.getSnapshot().lists).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Delete Weekend' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Delete Weekend' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(store.getSnapshot().lists.map((list) => list.name)).toEqual(['Family']);
    expect(location()).toBe('/my-lists?list=f');
    expect(screen.getByRole('heading', { name: 'Family' })).toHaveFocus();
  });

  it('shows the no-lists state after deleting the last list', async () => {
    const user = userEvent.setup();
    renderPage([savedList('w', 'Weekend')]);

    await user.click(screen.getByRole('button', { name: 'Delete Weekend' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(screen.getByText(/Lists let you group upcoming releases/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'My lists' })).toHaveFocus();
    expect(location()).toBe('/my-lists');
  });

  it('disables New list at five lists and says why', () => {
    renderPage(['A', 'B', 'C', 'D', 'E'].map((name) => savedList(name, name)));

    expect(screen.getByRole('button', { name: '+ New list' })).toBeDisabled();
    expect(screen.getByText('You can have up to 5 lists.')).toBeInTheDocument();
  });
});
