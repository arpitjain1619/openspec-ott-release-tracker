import { afterEach, describe, expect, it, vi } from 'vitest';

import { todayUtc } from '../../ui/use-today-utc.hook';
import { countdownLabel, daysUntil } from './countdown';

describe('countdown', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['2026-12-10', 0, 'today'],
    ['2026-12-11', 1, 'tomorrow'],
    ['2026-12-13', 3, 'in 3 days'],
    ['2027-03-14', 94, 'in 94 days'],
  ])('counts %s as %i day(s): %s', (releaseDate, days, label) => {
    expect(daysUntil(releaseDate, '2026-12-10')).toBe(days);
    expect(countdownLabel(days)).toBe(label);
  });

  it('counts across a daylight-saving change in UTC days', () => {
    expect(daysUntil('2027-03-29', '2027-03-27')).toBe(2);
  });

  it('uses the UTC date, not the local one', () => {
    vi.stubEnv('TZ', 'Pacific/Kiritimati');
    const lateUtcEvening = new Date(Date.UTC(2026, 11, 10, 23, 30));

    expect(todayUtc(lateUtcEvening)).toBe('2026-12-10');
  });
});
