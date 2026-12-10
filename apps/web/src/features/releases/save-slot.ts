import type { ReactNode } from 'react';

/** Renders extra controls for a release (the watchlist save menu) without coupling features. */
export type RenderSaveSlot = (release: {
  readonly id: number;
  readonly title: string;
}) => ReactNode;
