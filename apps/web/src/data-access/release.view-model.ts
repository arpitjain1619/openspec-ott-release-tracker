import type {
  Genre,
  Platform,
  ReleaseDetail,
  ReleaseList,
  ReleaseSummary,
  ReleaseType,
} from '@ott/shared';

export const PLATFORM_LABELS: Readonly<Record<Platform, string>> = {
  netflix: 'Netflix',
  jiohotstar: 'JioHotstar',
  sonyliv: 'SonyLIV',
};

export const RELEASE_TYPE_LABELS: Readonly<Record<ReleaseType, string>> = {
  movie: 'Movie',
  documentary: 'Documentary',
  show: 'Show',
};

export interface ReleaseCardViewModel {
  readonly id: number;
  readonly title: string;
  readonly releaseDate: string;
  readonly releaseDateLabel: string;
  readonly posterUrl: string | null;
  readonly genres: readonly Genre[];
  readonly platformLabel: string;
  readonly typeLabel: string;
}

export interface ReleaseDetailViewModel extends ReleaseCardViewModel {
  readonly description: string;
}

export interface ReleaseListViewModel {
  readonly releases: readonly ReleaseCardViewModel[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly totalPages: number;
}

// UTC on both sides so a visitor's time zone never moves a release by a day (A1).
const RELEASE_DATE_FORMAT = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatReleaseDate(isoDate: string): string {
  return RELEASE_DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}

export function toReleaseCard(release: ReleaseSummary): ReleaseCardViewModel {
  return {
    id: release.id,
    title: release.title,
    releaseDate: release.releaseDate,
    releaseDateLabel: formatReleaseDate(release.releaseDate),
    posterUrl: release.posterUrl,
    genres: release.genres,
    platformLabel: PLATFORM_LABELS[release.platform],
    typeLabel: RELEASE_TYPE_LABELS[release.type],
  };
}

export function toReleaseDetail(release: ReleaseDetail): ReleaseDetailViewModel {
  return { ...toReleaseCard(release), description: release.description };
}

export function toReleaseList(list: ReleaseList): ReleaseListViewModel {
  const { page, pageSize, total } = list.meta;
  return {
    releases: list.data.map(toReleaseCard),
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
