import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { expectNoAxeViolations } from '../../test/axe';
import {
  createTestWatchlistStore,
  savedList,
  watchlistWrapper,
} from '../../test/watchlist-fixtures';
import { SaveMenuContainer } from './save-menu.container';
import type { Watchlist } from './watchlist';

const TITLE = 'Monsoon Letters';
const RELEASE_ID = 1;

function renderMenu(lists: Watchlist[] = [], variant: 'icon' | 'labelled' = 'icon') {
  const { store } = createTestWatchlistStore(lists);
  const user = userEvent.setup();
  const view = render(
    <>
      <SaveMenuContainer releaseId={RELEASE_ID} releaseTitle={TITLE} variant={variant} />
      <button type="button">Elsewhere</button>
    </>,
    { wrapper: watchlistWrapper(store) },
  );
  const button = screen.getAllByRole('button', { expanded: false })[0];
  if (button === undefined) throw new Error('save button not rendered');
  return { store, user, view, button };
}

const listNames = (store: ReturnType<typeof createTestWatchlistStore>['store']) =>
  store
    .getSnapshot()
    .lists.filter((list) => list.entries.some((entry) => entry.id === RELEASE_ID))
    .map((list) => list.name);

describe('SaveMenu', () => {
  it('opens on click, focuses the first list and saves into two lists', async () => {
    const { store, user, button } = renderMenu([
      savedList('a', 'Weekend'),
      savedList('b', 'Family'),
    ]);

    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('checkbox', { name: 'Weekend' })).toHaveFocus();
    await user.click(screen.getByRole('checkbox', { name: 'Weekend' }));
    await user.click(screen.getByRole('checkbox', { name: 'Family' }));

    expect(listNames(store)).toEqual(['Weekend', 'Family']);
  });

  it('removes the release from the unchecked list only', async () => {
    const { store, user, button } = renderMenu([
      savedList('a', 'Weekend', [RELEASE_ID]),
      savedList('b', 'Family', [RELEASE_ID]),
    ]);

    await user.click(button);
    await user.click(screen.getByRole('checkbox', { name: 'Weekend' }));

    expect(listNames(store)).toEqual(['Family']);
  });

  it('works with the keyboard and Escape returns focus to the button', async () => {
    const { store, user, button } = renderMenu([savedList('a', 'Weekend')]);

    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    await user.keyboard('{Escape}');

    expect(listNames(store)).toEqual(['Weekend']);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('closes on an outside click and when focus tabs out', async () => {
    const { user, button } = renderMenu([savedList('a', 'Weekend')]);

    await user.click(button);
    await user.click(document.body);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();

    await user.click(button);
    await user.tab(); // checkbox -> New list
    await user.tab(); // New list -> Elsewhere
    expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('stays open when the clicked control is removed while the click is handled', async () => {
    // In a browser, React swaps "New list" for the form before the click reaches
    // document listeners, so the click target is already detached.
    const { user, button } = renderMenu();
    await user.click(button);
    const panel = document.getElementById(button.getAttribute('aria-controls') ?? '');
    const transient = document.createElement('span');
    transient.textContent = 'transient';
    panel?.append(transient);
    transient.addEventListener('click', () => {
      transient.remove();
    });

    await user.click(transient);

    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('disables a full list for releases not in it', async () => {
    const full = savedList('a', 'Family', [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const { user, button } = renderMenu([full, savedList('b', 'Weekend')]);

    await user.click(button);

    expect(screen.getByRole('checkbox', { name: 'Family (full)' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Weekend' })).toBeEnabled();
  });

  it('creates the first list with the release in it', async () => {
    const { store, user, button } = renderMenu();

    await user.click(button);
    expect(screen.getByText('You have no lists yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ New list' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: '+ New list' }));
    await user.type(screen.getByRole('textbox', { name: 'List name' }), 'Weekend{Enter}');

    expect(listNames(store)).toEqual(['Weekend']);
    expect(screen.getByRole('checkbox', { name: 'Weekend' })).toBeChecked();
    expect(button.querySelector('path')?.closest('svg')).toHaveAttribute('fill', 'currentColor');
  });

  it.each([
    ['', 'Enter a list name.'],
    ['x'.repeat(41), 'Use 40 characters or fewer.'],
    ['weekend', 'You already have a list with that name.'],
  ])('explains why the name %j is refused', async (name, message) => {
    const { store, user, button } = renderMenu([savedList('a', 'Weekend')]);

    await user.click(button);
    await user.click(screen.getByRole('button', { name: '+ New list' }));
    const input = screen.getByRole('textbox', { name: 'List name' });
    if (name !== '') await user.type(input, name);
    await user.click(screen.getByRole('button', { name: 'Create' }));

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(store.getSnapshot().lists).toHaveLength(1);
  });

  it('announces the five-list limit and disables New list', async () => {
    const five = ['A', 'B', 'C', 'D', 'E'].map((name) => savedList(name, name));
    const { user, button } = renderMenu(five);

    await user.click(button);

    expect(screen.getByRole('button', { name: '+ New list' })).toBeDisabled();
    expect(screen.getAllByRole('status').at(-1)).toHaveTextContent('You can have up to 5 lists.');
  });

  it('labels the detail variant with the saved count and the release', async () => {
    const { user } = renderMenu(
      [savedList('a', 'A', [RELEASE_ID]), savedList('b', 'B', [RELEASE_ID])],
      'labelled',
    );
    const labelled = screen.getByRole('button', { name: `Saved to 2 lists, ${TITLE}` });

    await user.click(labelled);
    expect(labelled).toHaveAttribute('aria-expanded', 'true');
  });

  it('has no axe violations when closed and open', async () => {
    const { user, view, button } = renderMenu([savedList('a', 'Weekend')]);

    await expectNoAxeViolations(view.container);
    await user.click(button);
    await expectNoAxeViolations(view.container);
  });
});
