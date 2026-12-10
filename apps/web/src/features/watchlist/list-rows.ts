import type { ReleaseCardViewModel } from '../../data-access/release.view-model';
import { countdownLabel, daysUntil } from './countdown';
import type { WatchlistEntry } from './watchlist';

export type ListRow =
  | {
      readonly isListed: true;
      readonly id: number;
      readonly title: string;
      readonly releaseDate: string;
      readonly releaseDateLabel: string;
      readonly platformLabel: string;
      readonly countdown: string;
    }
  | { readonly isListed: false; readonly id: number; readonly title: string };

/** Listed releases in the API's date order, then saved entries the API no longer returns. */
export function buildListRows(
  entries: readonly WatchlistEntry[],
  releases: readonly ReleaseCardViewModel[],
  today: string,
): ListRow[] {
  const savedIds = new Set(entries.map((entry) => entry.id));
  const listed: ListRow[] = releases
    .filter((release) => savedIds.has(release.id))
    .map((release) => ({
      isListed: true,
      id: release.id,
      title: release.title,
      releaseDate: release.releaseDate,
      releaseDateLabel: release.releaseDateLabel,
      platformLabel: release.platformLabel,
      countdown: countdownLabel(daysUntil(release.releaseDate, today)),
    }));
  const returnedIds = new Set(releases.map((release) => release.id));
  const unlisted: ListRow[] = entries
    .filter((entry) => !returnedIds.has(entry.id))
    .map((entry) => ({ isListed: false, id: entry.id, title: entry.title }));
  return [...listed, ...unlisted];
}
