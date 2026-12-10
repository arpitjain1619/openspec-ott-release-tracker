import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import type { ReleaseListViewModel } from '../../data-access/release.view-model';
import { expectNoAxeViolations } from '../../test/axe';
import { releaseListViewModel } from '../../test/release-fixtures';
import type { AsyncState } from './async-state';
import { EMPTY_MESSAGE, ReleaseGrid } from './release-grid.component';

function renderGrid(state: AsyncState<ReleaseListViewModel>) {
  const onRetry = vi.fn();
  const onClearFilters = vi.fn();
  const view = render(
    <MemoryRouter>
      <ReleaseGrid
        state={state}
        linkState={{ backSearch: '?type=show' }}
        onRetry={onRetry}
        onClearFilters={onClearFilters}
      />
    </MemoryRouter>,
  );
  return { ...view, onRetry, onClearFilters };
}

describe('ReleaseGrid', () => {
  it('shows busy placeholders while loading', async () => {
    const { container } = renderGrid({ status: 'loading' });

    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.getByText('Loading releases…')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('shows cards with title, date, platform, type and genres', async () => {
    const { container } = renderGrid({ status: 'success', data: releaseListViewModel(3) });

    expect(screen.getAllByRole('article')).toHaveLength(3);
    const link = screen.getByRole('link', { name: 'Release 1' });
    expect(link).toHaveAttribute('href', '/releases/1');
    expect(screen.getAllByText('14 Mar 2027')).toHaveLength(3);
    expect(screen.getAllByText(/Netflix · Movie/)).toHaveLength(3);
    expect(screen.getAllByRole('list', { name: 'Genres' })[0]).toHaveTextContent('DramaRomance');
    await expectNoAxeViolations(container);
  });

  it('reaches every card link with the keyboard', async () => {
    const user = userEvent.setup();
    renderGrid({ status: 'success', data: releaseListViewModel(3) });

    for (const title of ['Release 1', 'Release 2', 'Release 3']) {
      await user.tab();
      expect(screen.getByRole('link', { name: title })).toHaveFocus();
    }
  });

  it('shows the empty state with a working Clear filters button', async () => {
    const user = userEvent.setup();
    const { container, onClearFilters } = renderGrid({ status: 'empty' });

    expect(screen.getByText(EMPTY_MESSAGE)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClearFilters).toHaveBeenCalledOnce();
    await expectNoAxeViolations(container);
  });

  it('shows the error state with a working Try again button', async () => {
    const user = userEvent.setup();
    const { container, onRetry } = renderGrid({ status: 'error', message: 'It broke.' });

    expect(screen.getByRole('alert')).toHaveTextContent('It broke.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    await expectNoAxeViolations(container);
  });
});
