import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoAxeViolations } from '../../test/axe';
import { FilterPanel } from './filter-panel.component';
import { SearchBox } from './search-box.component';
import { SortSelect } from './sort-select.component';
import { SEARCH_DEBOUNCE_MS } from './use-debounced-value.hook';

describe('FilterPanel', () => {
  it('reports selections for each group', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(
      <FilterPanel platform={['netflix']} type={[]} genre={[]} onChange={onChange} />,
    );

    await user.click(screen.getByRole('checkbox', { name: 'SonyLIV' }));
    await user.click(screen.getByRole('checkbox', { name: 'Show' }));
    await user.click(screen.getByRole('checkbox', { name: 'Netflix' }));

    expect(onChange.mock.calls).toEqual([
      [{ platform: ['netflix', 'sonyliv'] }],
      [{ type: ['show'] }],
      [{ platform: [] }],
    ]);
    expect(screen.getByRole('group', { name: 'Genre' })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('toggles the panel on small screens with aria-expanded', async () => {
    const user = userEvent.setup();
    render(<FilterPanel platform={[]} type={[]} genre={[]} onChange={vi.fn()} />);
    const toggle = screen.getByRole('button', { name: 'Filters' });
    const panel = document.getElementById(toggle.getAttribute('aria-controls') ?? '');

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(panel?.className).toMatch(/(^| )hidden /);

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(panel?.className).not.toMatch(/(^| )hidden /);
    expect(panel?.className).toContain('md:flex');
  });

  it('operates checkboxes with the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FilterPanel platform={[]} type={[]} genre={[]} onChange={onChange} />);

    await user.tab();
    expect(screen.getByRole('button', { name: 'Filters' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('checkbox', { name: 'Netflix' })).toHaveFocus();
    await user.keyboard(' ');

    expect(onChange).toHaveBeenCalledWith({ platform: ['netflix'] });
  });
});

describe('SearchBox', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('emits one trimmed search after typing settles', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSearch = vi.fn();
    const { container } = render(<SearchBox value="" onSearch={onSearch} />);

    await user.type(screen.getByRole('searchbox', { name: 'Search titles' }), ' monsoon');
    expect(onSearch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    await vi.waitFor(() => {
      expect(onSearch).toHaveBeenCalledOnce();
    });
    expect(onSearch).toHaveBeenCalledWith('monsoon');
    await expectNoAxeViolations(container);
  });

  it('shows a value changed from outside', () => {
    const { rerender } = render(<SearchBox value="ferry" onSearch={vi.fn()} />);

    rerender(<SearchBox value="" onSearch={vi.fn()} />);

    expect(screen.getByRole('searchbox', { name: 'Search titles' })).toHaveValue('');
  });
});

describe('SortSelect', () => {
  it('reports the chosen sort and is labelled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<SortSelect value="releaseDate" onChange={onChange} />);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'Title (A-Z)');

    expect(onChange).toHaveBeenCalledWith('title');
    await expectNoAxeViolations(container);
  });
});
