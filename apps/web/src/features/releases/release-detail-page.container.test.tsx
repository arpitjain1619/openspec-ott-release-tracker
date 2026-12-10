import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../data-access/api-client';
import { toReleaseDetail } from '../../data-access/release.view-model';
import { getRelease } from '../../data-access/releases.service';
import { expectNoAxeViolations } from '../../test/axe';
import { releaseDetail } from '../../test/release-fixtures';
import { renderWithWatchlists } from '../../test/watchlist-fixtures';
import { backHrefFrom, ReleaseDetailPageContainer } from './release-detail-page.container';

vi.mock('../../data-access/releases.service');
const getMock = vi.mocked(getRelease);

function renderDetail(path: string, state?: unknown) {
  return renderWithWatchlists(
    <MemoryRouter initialEntries={[{ pathname: path, state }]}>
      <Routes>
        <Route path="/releases/:releaseId" element={<ReleaseDetailPageContainer />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ReleaseDetailPageContainer', () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it('shows loading, then every field, and sets the document title', async () => {
    getMock.mockResolvedValue(toReleaseDetail(releaseDetail({ id: 12, platform: 'sonyliv' })));
    const { container } = renderDetail('/releases/12');

    expect(screen.getByText('Loading release…')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Monsoon Letters' })).toBeInTheDocument();
    expect(screen.getByText('A postman delivers old letters.')).toBeInTheDocument();
    expect(screen.getByText('14 Mar 2027')).toBeInTheDocument();
    expect(screen.getByText('SonyLIV')).toBeInTheDocument();
    expect(screen.getByText('Movie')).toBeInTheDocument();
    expect(screen.getByText('Drama, Romance')).toBeInTheDocument();
    // The title is set in an effect after the content commits.
    await waitFor(() => {
      expect(document.title).toBe('Monsoon Letters · OTT Release Tracker');
    });
    expect(getMock.mock.calls[0]?.[0]).toBe(12);
    await expectNoAxeViolations(container);
  });

  it('shows the poster fallback when there is no poster', async () => {
    getMock.mockResolvedValue(toReleaseDetail(releaseDetail({ posterUrl: null })));
    renderDetail('/releases/1');

    expect(
      await screen.findByRole('img', { name: 'No poster available for Monsoon Letters' }),
    ).toBeInTheDocument();
  });

  it('shows not-found for a 404', async () => {
    getMock.mockRejectedValue(new ApiError(404, 'Release 9 was not found.'));
    const { container } = renderDetail('/releases/9');

    expect(await screen.findByRole('heading', { name: 'Release not found' })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('shows not-found for a non-numeric id without a request', () => {
    renderDetail('/releases/abc');

    expect(screen.getByRole('heading', { name: 'Release not found' })).toBeInTheDocument();
    expect(getMock).not.toHaveBeenCalled();
  });

  it('shows an error and retries', async () => {
    const user = userEvent.setup();
    getMock.mockRejectedValueOnce(new ApiError(0, 'Could not reach the releases service.'));
    getMock.mockResolvedValueOnce(toReleaseDetail(releaseDetail()));
    renderDetail('/releases/1');

    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Monsoon Letters' })).toBeInTheDocument();
  });

  it('links back to the list with its previous query and is keyboard reachable', async () => {
    const user = userEvent.setup();
    getMock.mockResolvedValue(toReleaseDetail(releaseDetail()));
    renderDetail('/releases/1', { backSearch: '?type=show&page=2' });
    await screen.findByRole('heading', { name: 'Monsoon Letters' });

    await user.tab();

    const backLink = screen.getByRole('link', { name: '← Back to results' });
    expect(backLink).toHaveFocus();
    expect(backLink).toHaveAttribute('href', '/?type=show&page=2');
  });
  it('saves the release to a new list from the detail page', async () => {
    getMock.mockResolvedValue(toReleaseDetail(releaseDetail({ id: 12 })));
    const user = userEvent.setup();
    const { store } = renderDetail('/releases/12');

    await user.click(await screen.findByRole('button', { name: 'Save to list, Monsoon Letters' }));
    await user.click(screen.getByRole('button', { name: '+ New list' }));
    await user.type(screen.getByRole('textbox', { name: 'List name' }), 'Weekend{Enter}');

    expect(store.getSnapshot().lists).toEqual([
      expect.objectContaining({ name: 'Weekend', entries: [{ id: 12, title: 'Monsoon Letters' }] }),
    ]);
    expect(
      screen.getByRole('button', { name: 'Saved to 1 list, Monsoon Letters' }),
    ).toBeInTheDocument();
  });
});

describe('backHrefFrom', () => {
  it.each([
    [undefined, '/'],
    [{ backSearch: 42 }, '/'],
    [{ backSearch: 'javascript:alert(1)' }, '/'],
    [{ backSearch: '' }, '/'],
    [{ backSearch: '?q=ferry' }, '/?q=ferry'],
  ])('maps %j to %s', (state, expected) => {
    expect(backHrefFrom(state)).toBe(expected);
  });
});
