const MS_PER_DAY = 86_400_000;

function utcDayNumber(isoDate: string): number {
  return Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / MS_PER_DAY);
}

/** Whole UTC days from `today` to `releaseDate`; both are `YYYY-MM-DD`. */
export function daysUntil(releaseDate: string, today: string): number {
  return utcDayNumber(releaseDate) - utcDayNumber(today);
}

export function countdownLabel(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${String(days)} days`;
}
