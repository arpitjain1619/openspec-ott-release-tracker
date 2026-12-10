import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { expectNoAxeViolations } from '../../test/axe';
import type { ThemePreference } from './theme';
import { ThemeSwitcher } from './theme-switcher.component';

function renderSwitcher(preference: ThemePreference = 'system') {
  const onChange = vi.fn<(preference: ThemePreference) => void>();
  const view = render(<ThemeSwitcher preference={preference} onChange={onChange} />);
  return { ...view, onChange };
}

describe('ThemeSwitcher', () => {
  it('is a named group of three options with the current one selected', async () => {
    const { container } = renderSwitcher('dark');

    const group = screen.getByRole('group', { name: 'Theme' });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Light' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'System' })).not.toBeChecked();
    await expectNoAxeViolations(container);
  });

  it('reports a clicked option', async () => {
    const user = userEvent.setup();
    const { onChange } = renderSwitcher('system');

    await user.click(screen.getByText('Light'));

    expect(onChange).toHaveBeenCalledWith('light');
  });

  it('moves the selection with the arrow keys and keeps focus on the control', async () => {
    const user = userEvent.setup();
    const { onChange } = renderSwitcher('light');

    await user.tab();
    expect(screen.getByRole('radio', { name: 'Light' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');

    expect(onChange).toHaveBeenLastCalledWith('dark');
    expect(screen.getByRole('radio', { name: 'Dark' })).toHaveFocus();
  });

  it('draws the shared focus ring on the visible option', () => {
    renderSwitcher();

    expect(screen.getByText('System').className).toContain('peer-focus-visible:ring-2');
  });
});
