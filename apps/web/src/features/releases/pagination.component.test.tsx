import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { expectNoAxeViolations } from '../../test/axe';
import { Pagination } from './pagination.component';
import { ResultsStatus } from './results-status.component';

describe('Pagination', () => {
  it('shows the position and moves forward', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const { container } = render(
      <Pagination page={2} totalPages={4} onPageChange={onPageChange} />,
    );

    expect(screen.getByText('Page 2 of 4')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(onPageChange).toHaveBeenCalledWith(3);
    await expectNoAxeViolations(container);
  });

  it('disables Previous on the first page and Next on the last', () => {
    const { rerender } = render(<Pagination page={1} totalPages={4} onPageChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

    rerender(<Pagination page={4} totalPages={4} onPageChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('operates with the keyboard', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={2} totalPages={4} onPageChange={onPageChange} />);

    await user.tab();
    await user.keyboard('{Enter}');

    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});

describe('ResultsStatus', () => {
  it('is silent while loading and announces the count afterwards', async () => {
    const { rerender, container } = render(<ResultsStatus total={null} />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveTextContent('');

    rerender(<ResultsStatus total={12} />);
    expect(region).toHaveTextContent('12 releases found');
    rerender(<ResultsStatus total={1} />);
    expect(region).toHaveTextContent('1 release found');
    await expectNoAxeViolations(container);
  });
});
