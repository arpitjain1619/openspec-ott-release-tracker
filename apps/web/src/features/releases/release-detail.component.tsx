import { memo, type ReactNode } from 'react';

import type { ReleaseDetailViewModel } from '../../data-access/release.view-model';
import { ReleasePoster } from './release-poster.component';

export interface ReleaseDetailProps {
  readonly release: ReleaseDetailViewModel;
  readonly saveSlot?: ReactNode;
}

/** Decorative blurred copy of the poster behind the hero; hidden from assistive tech. */
function HeroBackdrop({ posterUrl }: { readonly posterUrl: string | null }) {
  // Clipping lives here, not on the article, so the save menu popover is not cut off.
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden rounded-md">
      {posterUrl !== null && (
        <img
          src={posterUrl}
          alt=""
          aria-hidden="true"
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 -z-10 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-canvas via-canvas/80 to-canvas/30" />
    </div>
  );
}

function MetadataItem({ label, children }: { readonly label: string; readonly children: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

function ReleaseDetailComponent({ release, saveSlot }: ReleaseDetailProps) {
  return (
    <article className="relative isolate rounded-md">
      <HeroBackdrop posterUrl={release.posterUrl} />
      <div className="flex flex-col gap-6 p-4 sm:p-6 md:flex-row md:items-end md:gap-10 md:p-10">
        <div className="w-40 shrink-0 shadow-2xl shadow-black sm:w-48 md:w-64">
          <ReleasePoster title={release.title} posterUrl={release.posterUrl} />
        </div>
        <div className="flex flex-col gap-5">
          <h1 className="text-3xl font-black leading-tight md:text-5xl">{release.title}</h1>
          {saveSlot}
          <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div className="flex flex-col">
              <dt className="text-xs uppercase tracking-wider text-muted">Release date</dt>
              <dd className="font-semibold">
                <time dateTime={release.releaseDate}>{release.releaseDateLabel}</time>
              </dd>
            </div>
            <MetadataItem label="Platform">{release.platformLabel}</MetadataItem>
            <MetadataItem label="Type">{release.typeLabel}</MetadataItem>
            <MetadataItem label="Genres">{release.genres.join(', ')}</MetadataItem>
          </dl>
          <p className="max-w-prose text-base leading-relaxed md:text-lg">{release.description}</p>
        </div>
      </div>
    </article>
  );
}

export const ReleaseDetail = memo(ReleaseDetailComponent);
