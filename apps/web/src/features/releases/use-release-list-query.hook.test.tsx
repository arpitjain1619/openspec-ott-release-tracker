import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SEARCH_DEBOUNCE_MS, useDebouncedValue } from './use-debounced-value.hook';
import { useReleaseListQuery } from './use-release-list-query.hook';

function renderQueryHook(initialUrl: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initialUrl]}>{children}</MemoryRouter>
  );
  return renderHook(() => ({ controls: useReleaseListQuery(), location: useLocation() }), {
    wrapper,
  });
}

describe('useReleaseListQuery', () => {
  it('reads the query from the URL', () => {
    const { result } = renderQueryHook('/?type=show&page=2');

    expect(result.current.controls.query.type).toEqual(['show']);
    expect(result.current.controls.query.page).toBe(2);
  });

  it('resets to page 1 when a filter changes', () => {
    const { result } = renderQueryHook('/?page=3');

    act(() => {
      result.current.controls.updateFilters({ platform: ['netflix', 'sonyliv'] });
    });

    expect(result.current.location.search).toBe('?platform=netflix&platform=sonyliv');
  });

  it('keeps filters when changing page', () => {
    const { result } = renderQueryHook('/?genre=Drama');

    act(() => {
      result.current.controls.goToPage(2);
    });

    expect(result.current.location.search).toBe('?genre=Drama&page=2');
  });

  it('clears everything on reset', () => {
    const { result } = renderQueryHook('/?genre=Drama&q=ferry&sort=title');

    act(() => {
      result.current.controls.resetQuery();
    });

    expect(result.current.location.search).toBe('');
  });
});

describe('useDebouncedValue', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('updates once, 300 ms after the last change', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, SEARCH_DEBOUNCE_MS),
      { initialProps: { value: '' } },
    );

    rerender({ value: 'm' });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    rerender({ value: 'mon' });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1);
    });
    expect(result.current).toBe('');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('mon');
  });
});
