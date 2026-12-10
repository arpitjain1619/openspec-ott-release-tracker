import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { expectNoAxeViolations } from '../../test/axe';
import { ReleasePoster } from './release-poster.component';

describe('ReleasePoster', () => {
  it('renders a lazy, no-referrer image with alt text and a fixed ratio', async () => {
    const { container } = render(
      <ReleasePoster title="Signal Lost" posterUrl="https://images.example/signal.png" />,
    );

    const image = screen.getByRole('img', { name: 'Poster for Signal Lost' });
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(image).toHaveAttribute('width', '400');
    expect(image).toHaveAttribute('height', '600');
    expect(image.className).toContain('aspect-poster');
    await expectNoAxeViolations(container);
  });

  it('shows the fallback when there is no poster URL', async () => {
    const { container } = render(<ReleasePoster title="Signal Lost" posterUrl={null} />);

    const fallback = screen.getByRole('img', { name: 'No poster available for Signal Lost' });
    expect(fallback.className).toContain('aspect-poster');
    await expectNoAxeViolations(container);
  });

  it('swaps to the fallback at the same ratio when the image fails', () => {
    render(<ReleasePoster title="Signal Lost" posterUrl="https://posters.invalid/x.jpg" />);

    fireEvent.error(screen.getByRole('img', { name: 'Poster for Signal Lost' }));

    const fallback = screen.getByRole('img', { name: 'No poster available for Signal Lost' });
    expect(fallback.className).toContain('aspect-poster');
  });
});
