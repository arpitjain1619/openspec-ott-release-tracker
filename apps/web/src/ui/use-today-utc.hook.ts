import { useState } from 'react';

/** Today's date in UTC as `YYYY-MM-DD`, read once per mount. */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function useTodayUtc(): string {
  const [today] = useState(() => todayUtc());
  return today;
}
