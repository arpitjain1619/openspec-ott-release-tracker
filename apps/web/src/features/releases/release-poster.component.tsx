import { memo, useState } from 'react';

export interface ReleasePosterProps {
  readonly title: string;
  readonly posterUrl: string | null;
}

const POSTER_WIDTH = 400;
const POSTER_HEIGHT = 600;
const POSTER_BOX = 'aspect-poster w-full rounded-md';

function ReleasePosterComponent({ title, posterUrl }: ReleasePosterProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const isUnavailable = posterUrl === null || failedUrl === posterUrl;

  if (isUnavailable) {
    return (
      <div
        role="img"
        aria-label={`No poster available for ${title}`}
        className={`${POSTER_BOX} flex items-end bg-gradient-to-t from-placeholder-deep to-placeholder p-3 text-left text-sm font-bold text-placeholder-ink`}
      >
        <span aria-hidden="true">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={posterUrl}
      alt={`Poster for ${title}`}
      width={POSTER_WIDTH}
      height={POSTER_HEIGHT}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        setFailedUrl(posterUrl);
      }}
      className={`${POSTER_BOX} bg-placeholder object-cover`}
    />
  );
}

export const ReleasePoster = memo(ReleasePosterComponent);
