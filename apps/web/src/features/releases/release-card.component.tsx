import { memo } from 'react';
import { Link } from 'react-router';

import type { ReleaseCardViewModel } from '../../data-access/release.view-model';
import { FOCUS_RING } from '../../ui/focus-ring';
import { ReleasePoster } from './release-poster.component';

export interface DetailLinkState {
  readonly backSearch: string;
}

export interface ReleaseCardProps {
  readonly release: ReleaseCardViewModel;
  readonly linkState: DetailLinkState;
}

function ReleaseCardComponent({ release, linkState }: ReleaseCardProps) {
  return (
    <article className="group relative flex h-full flex-col gap-2">
      <div className="overflow-hidden rounded-md shadow-lg shadow-black/50 transition-transform duration-300 group-focus-within:scale-105 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
        <ReleasePoster title={release.title} posterUrl={release.posterUrl} />
      </div>
      <h2 className="text-sm font-semibold leading-snug sm:text-base">
        {/* The link's ::after covers the card so the whole card is clickable. */}
        <Link
          to={`/releases/${String(release.id)}`}
          state={linkState}
          className={`rounded after:absolute after:inset-0 after:content-[''] ${FOCUS_RING}`}
        >
          {release.title}
        </Link>
      </h2>
      <p className="text-xs text-muted sm:text-sm">
        <time dateTime={release.releaseDate}>{release.releaseDateLabel}</time>
        {' · '}
        {release.platformLabel} · {release.typeLabel}
      </p>
      <ul aria-label="Genres" className="mt-auto flex flex-wrap gap-1">
        {release.genres.map((genre) => (
          <li key={genre} className="rounded-sm bg-surface px-2 py-0.5 text-xs text-muted">
            {genre}
          </li>
        ))}
      </ul>
    </article>
  );
}

export const ReleaseCard = memo(ReleaseCardComponent);
